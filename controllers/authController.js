const FileDb = require('../utils/fileDb');
const usersDb = new FileDb('users.json');
const driversDb = new FileDb('drivers.json');

class AuthController {
  async register(req, res) {
    try {
      const { name, email, phone, password, role, carType, carNumber, pricePerKm } = req.body;
      
      // Check if user exists
      const existingUser = usersDb.findOne(u => u.email === email);
      if (existingUser) {
        return res.status(400).json({ error: 'User already exists' });
      }
      
      // Create new user
      const newUser = usersDb.create({
        name,
        email,
        phone,
        password,
        role: role || 'client',
        token: `token_${Date.now()}_${Math.random()}`
      });
      
      // If role is driver, save car info to drivers.json
      if (role === 'driver') {
        const newDriver = driversDb.create({
          id: newUser.id,
          name: name,
          phone: phone,
          email: email,
          carType: carType || '',
          carNumber: carNumber || '',
          pricePerKm: parseInt(pricePerKm) || 0,
          rating: 0,
          totalTrips: 0,
          available: true,
          completionRate: 0,
          experience: 0,
          createdAt: new Date().toISOString()
        });
        console.log('Driver created:', newDriver);
      }
      
      // Remove password from response
      const { password: _, ...userWithoutPassword } = newUser;
      
      res.status(201).json({
        message: 'User created successfully',
        user: userWithoutPassword,
        token: newUser.token
      });
    } catch (error) {
      console.error('Register error:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async login(req, res) {
    try {
      const { email, password } = req.body;
      
      const user = usersDb.findOne(u => u.email === email && u.password === password);
      
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      
      // Update token
      const updatedUser = usersDb.update(user.id, {
        token: `token_${Date.now()}_${Math.random()}`
      });
      
      // If driver, get car info from drivers.json
      let userData = { ...updatedUser };
      if (user.role === 'driver') {
        const driverInfo = driversDb.findOne(d => d.id === user.id);
        if (driverInfo) {
          userData = {
            ...userData,
            carType: driverInfo.carType,
            carNumber: driverInfo.carNumber,
            pricePerKm: driverInfo.pricePerKm,
            rating: driverInfo.rating,
            totalTrips: driverInfo.totalTrips,
            available: driverInfo.available
          };
        }
      }
      
      const { password: _, ...userWithoutPassword } = userData;
      
      res.json({
        message: 'Login successful',
        user: userWithoutPassword,
        token: updatedUser.token
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
  
  async getMe(req, res) {
    try {
      const user = usersDb.findById(req.user.id);
      
      // If driver, get car info
      let userData = { ...user };
      if (user.role === 'driver') {
        const driverInfo = driversDb.findOne(d => d.id === user.id);
        if (driverInfo) {
          userData = {
            ...userData,
            carType: driverInfo.carType,
            carNumber: driverInfo.carNumber,
            pricePerKm: driverInfo.pricePerKm,
            rating: driverInfo.rating,
            totalTrips: driverInfo.totalTrips,
            available: driverInfo.available
          };
        }
      }
      
      const { password: _, ...userWithoutPassword } = userData;
      res.json(userWithoutPassword);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new AuthController();
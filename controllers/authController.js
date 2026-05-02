const FileDb = require('../utils/fileDb');
const usersDb = new FileDb('users.json');

class AuthController {
  async register(req, res) {
    try {
      const { name, email, phone, password, role = 'client' } = req.body;
      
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
        password, // In production, hash this password!
        role,
        token: `token_${Date.now()}_${Math.random()}`
      });
      
      // Remove password from response
      const { password: _, ...userWithoutPassword } = newUser;
      
      res.status(201).json({
        message: 'User created successfully',
        user: userWithoutPassword,
        token: newUser.token
      });
    } catch (error) {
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
      
      const { password: _, ...userWithoutPassword } = updatedUser;
      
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
      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new AuthController();
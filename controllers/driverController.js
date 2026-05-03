const FileDb = require('../utils/fileDb');
const driversDb = new FileDb('drivers.json');
const usersDb = new FileDb('users.json');

class DriverController {
  // Barcha haydovchilarni olish
  async getAll(req, res) {
    try {
      const { available, carType, minRating, search } = req.query;
      let drivers = driversDb.findAll();
      
      // Filter by availability
      if (available === 'true') {
        drivers = drivers.filter(d => d.available === true);
      }
      
      // Filter by car type
      if (carType) {
        drivers = drivers.filter(d => d.carType === carType);
      }
      
      // Filter by minimum rating
      if (minRating) {
        drivers = drivers.filter(d => (d.rating || 0) >= parseFloat(minRating));
      }
      
      // Search by name or car number
      if (search) {
        const searchLower = search.toLowerCase();
        drivers = drivers.filter(d => 
          d.name?.toLowerCase().includes(searchLower) ||
          d.carNumber?.toLowerCase().includes(searchLower)
        );
      }
      
      res.json(drivers);
    } catch (error) {
      console.error('Error in getAll:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  // Bitta haydovchini olish
  async getById(req, res) {
    try {
      const driver = driversDb.findById(req.params.id);
      if (!driver) {
        return res.status(404).json({ error: 'Driver not found' });
      }
      res.json(driver);
    } catch (error) {
      console.error('Error in getById:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  // Haydovchi yaratish (registratsiyadan keyin)
  async create(req, res) {
    try {
      const { name, phone, email, carType, carNumber, pricePerKm } = req.body;
      
      const newDriver = driversDb.create({
        name,
        phone,
        email,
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
      
      res.status(201).json(newDriver);
    } catch (error) {
      console.error('Error in create:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  // Haydovchi ma'lumotlarini yangilash
  async update(req, res) {
    try {
      const driverId = parseInt(req.params.id);
      const driver = driversDb.findById(driverId);
      
      if (!driver) {
        return res.status(404).json({ error: 'Driver not found' });
      }
      
      // Ruxsatni tekshirish: faqat o'zini yoki admin
      if (req.user.id !== driverId && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }
      
      // Yangilash mumkin bo'lgan maydonlar
      const allowedUpdates = ['carType', 'carNumber', 'pricePerKm', 'available', 'rating', 'totalTrips', 'completionRate', 'experience'];
      const updates = {};
      
      for (const key of allowedUpdates) {
        if (req.body[key] !== undefined) {
          updates[key] = req.body[key];
        }
      }
      
      const updatedDriver = driversDb.update(driverId, updates);
      res.json(updatedDriver);
    } catch (error) {
      console.error('Error in update:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  // Haydovchini o'chirish (faqat admin)
  async delete(req, res) {
    try {
      const driverId = parseInt(req.params.id);
      const driver = driversDb.findById(driverId);
      
      if (!driver) {
        return res.status(404).json({ error: 'Driver not found' });
      }
      
      // Faqat admin o'chira oladi
      if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized - Admin only' });
      }
      
      driversDb.delete(driverId);
      
      // Haydovchini users.json dan ham o'chirish (ixtiyoriy)
      const userToDelete = usersDb.findOne(u => u.id === driverId && u.role === 'driver');
      if (userToDelete) {
        usersDb.delete(driverId);
      }
      
      res.json({ message: 'Driver deleted successfully' });
    } catch (error) {
      console.error('Error in delete:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  // Haydovchi statistikasini olish
  async getStats(req, res) {
    try {
      const drivers = driversDb.findAll();
      const totalDrivers = drivers.length;
      const availableDrivers = drivers.filter(d => d.available).length;
      const busyDrivers = totalDrivers - availableDrivers;
      const avgRating = drivers.reduce((sum, d) => sum + (d.rating || 0), 0) / totalDrivers || 0;
      
      res.json({
        total: totalDrivers,
        available: availableDrivers,
        busy: busyDrivers,
        avgRating: avgRating.toFixed(1)
      });
    } catch (error) {
      console.error('Error in getStats:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  // Haydovchi holatini o'zgartirish (mavjud/band)
  async toggleAvailability(req, res) {
    try {
      const driverId = parseInt(req.params.id);
      const driver = driversDb.findById(driverId);
      
      if (!driver) {
        return res.status(404).json({ error: 'Driver not found' });
      }
      
      const updatedDriver = driversDb.update(driverId, { 
        available: !driver.available 
      });
      
      res.json(updatedDriver);
    } catch (error) {
      console.error('Error in toggleAvailability:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new DriverController();
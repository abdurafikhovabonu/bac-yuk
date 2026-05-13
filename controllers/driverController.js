const User = require('../models/User');

class DriverController {
  async getAll(req, res) {
    try {
      const { available, carType, minRating, search } = req.query;
      let query = { role: 'driver' };
      
      if (available === 'true') {
        query.available = true;
      }
      
      if (carType) {
        query.carType = carType;
      }
      
      if (minRating) {
        query.rating = { $gte: parseFloat(minRating) };
      }
      
      if (search) {
        query.$or = [
          { name: { $regex: search, $options: 'i' } },
          { carNumber: { $regex: search, $options: 'i' } }
        ];
      }
      
      const drivers = await User.find(query).select('-password -token');
      res.json(drivers);
    } catch (error) {
      console.error('Error in getAll:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async getById(req, res) {
    try {
      const driver = await User.findById(req.params.id).select('-password -token');
      if (!driver || driver.role !== 'driver') {
        return res.status(404).json({ error: 'Driver not found' });
      }
      res.json(driver);
    } catch (error) {
      console.error('Error in getById:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async update(req, res) {
    try {
      const driver = await User.findById(req.params.id);
      if (!driver || driver.role !== 'driver') {
        return res.status(404).json({ error: 'Driver not found' });
      }
      
      if (driver._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }
      
      const allowedUpdates = ['carType', 'carNumber', 'pricePerKm', 'available', 'rating', 'totalTrips'];
      const updates = {};
      
      for (const key of allowedUpdates) {
        if (req.body[key] !== undefined) {
          updates[key] = req.body[key];
        }
      }
      
      const updatedDriver = await User.findByIdAndUpdate(
        req.params.id,
        { ...updates, updatedAt: new Date() },
        { new: true }
      ).select('-password -token');
      
      res.json(updatedDriver);
    } catch (error) {
      console.error('Error in update:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async delete(req, res) {
    try {
      const driver = await User.findById(req.params.id);
      if (!driver || driver.role !== 'driver') {
        return res.status(404).json({ error: 'Driver not found' });
      }
      
      if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }
      
      await User.findByIdAndDelete(req.params.id);
      res.json({ message: 'Driver deleted successfully' });
    } catch (error) {
      console.error('Error in delete:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new DriverController();
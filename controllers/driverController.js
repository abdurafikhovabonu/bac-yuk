const FileDb = require('../utils/fileDb');
const driversDb = new FileDb('drivers.json');

class DriverController {
  async getAll(req, res) {
    try {
      const { available, carType, minRating } = req.query;
      let drivers = driversDb.findAll();
      
      if (available === 'true') {
        drivers = drivers.filter(d => d.available === true);
      }
      
      if (carType) {
        drivers = drivers.filter(d => d.carType === carType);
      }
      
      if (minRating) {
        drivers = drivers.filter(d => d.rating >= parseFloat(minRating));
      }
      
      res.json(drivers);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
  
  async getById(req, res) {
    try {
      const driver = driversDb.findById(req.params.id);
      if (!driver) {
        return res.status(404).json({ error: 'Driver not found' });
      }
      
      res.json(driver);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
  
  async update(req, res) {
    try {
      const driver = driversDb.findById(req.params.id);
      if (!driver) {
        return res.status(404).json({ error: 'Driver not found' });
      }
      
      const updatedDriver = driversDb.update(req.params.id, req.body);
      res.json(updatedDriver);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new DriverController();
const User = require('../models/User');

class UserController {
  async getAll(req, res) {
    try {
      if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }
      const users = await User.find().select('-password -token');
      res.json(users);
    } catch (error) {
      console.error('Error in getAll:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async getById(req, res) {
    try {
      const targetId = req.params.id;
      if (
        req.user.role !== 'admin' &&
        targetId !== req.user._id.toString()
      ) {
        return res.status(403).json({ error: 'Unauthorized' });
      }
      const user = await User.findById(targetId).select('-password -token');
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json(user);
    } catch (error) {
      console.error('Error in getById:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async updateRole(req, res) {
    try {
      const { role } = req.body;
      const user = await User.findById(req.params.id);
      
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      
      if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }
      
      user.role = role;
      user.updatedAt = new Date();
      await user.save();
      
      const { password, token, ...userData } = user.toObject();
      res.json(userData);
    } catch (error) {
      console.error('Error in updateRole:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async delete(req, res) {
    try {
      const user = await User.findById(req.params.id);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      
      if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }
      
      await User.findByIdAndDelete(req.params.id);
      res.json({ message: 'User deleted successfully' });
    } catch (error) {
      console.error('Error in delete:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new UserController();
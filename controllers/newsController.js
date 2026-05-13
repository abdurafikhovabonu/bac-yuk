const News = require('../models/News');
const mongoose = require('mongoose');

const requireAdmin = (req, res) => {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Unauthorized' });
    return false;
  }
  return true;
};

class NewsController {
  async getAll(req, res) {
    try {
      const news = await News.find({ published: true }).sort({ createdAt: -1 });
      res.json(news);
    } catch (error) {
      console.error('Error in getAll:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /** Barcha yangiliklar (nashr etilgan + qoralama) — faqat admin */
  async listAdmin(req, res) {
    try {
      if (!requireAdmin(req, res)) return;
      const list = await News.find().sort({ createdAt: -1 });
      res.json(list);
    } catch (error) {
      console.error('Error in listAdmin:', error);
      res.status(500).json({ error: error.message });
    }
  }

  async getByIdAdmin(req, res) {
    try {
      if (!requireAdmin(req, res)) return;
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Invalid news ID' });
      }
      const item = await News.findById(id);
      if (!item) {
        return res.status(404).json({ error: 'News not found' });
      }
      res.json(item);
    } catch (error) {
      console.error('Error in getByIdAdmin:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async getBySlug(req, res) {
    try {
      const news = await News.findOne({ slug: req.params.slug, published: true });
      if (!news) {
        return res.status(404).json({ error: 'News not found' });
      }
      
      news.views = (news.views || 0) + 1;
      await news.save();
      
      res.json(news);
    } catch (error) {
      console.error('Error in getBySlug:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async create(req, res) {
    try {
      if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }
      
      const news = await News.create(req.body);
      res.status(201).json(news);
    } catch (error) {
      console.error('Error in create:', error);
      res.status(500).json({ error: error.message });
    }
  }

  async update(req, res) {
    try {
      if (!requireAdmin(req, res)) return;
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Invalid news ID' });
      }
      const body = { ...req.body, updatedAt: new Date() };
      delete body._id;
      delete body.createdAt;
      const item = await News.findByIdAndUpdate(id, body, { new: true, runValidators: true });
      if (!item) {
        return res.status(404).json({ error: 'News not found' });
      }
      res.json(item);
    } catch (error) {
      console.error('Error in update:', error);
      res.status(500).json({ error: error.message });
    }
  }

  async remove(req, res) {
    try {
      if (!requireAdmin(req, res)) return;
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Invalid news ID' });
      }
      const item = await News.findByIdAndDelete(id);
      if (!item) {
        return res.status(404).json({ error: 'News not found' });
      }
      res.json({ message: 'Deleted' });
    } catch (error) {
      console.error('Error in remove:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new NewsController();
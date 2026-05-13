const News = require('../models/News');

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
}

module.exports = new NewsController();
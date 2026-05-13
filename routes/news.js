// const express = require('express');
// const router = express.Router();
// const FileDb = require('../utils/fileDb');

// const newsDb = new FileDb('news.json');

// // GET all news
// router.get('/', (req, res) => {
//   try {
//     const news = newsDb.findAll().filter(n => n.published === true);
//     res.json(news);
//   } catch (error) {
//     res.status(500).json({ error: error.message });
//   }
// });

// // GET single news by slug
// router.get('/:slug', (req, res) => {
//   try {
//     const news = newsDb.findOne(n => n.slug === req.params.slug && n.published === true);
//     if (!news) {
//       return res.status(404).json({ error: 'News not found' });
//     }
    
//     // Increment views
//     newsDb.update(news.id, { views: news.views + 1 });
    
//     res.json(news);
//   } catch (error) {
//     res.status(500).json({ error: error.message });
//   }
// });

// module.exports = router;
const express = require('express');
const router = express.Router();
const newsController = require('../controllers/newsController');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/', newsController.getAll.bind(newsController));

// Admin (/:slug dan oldin)
router.get('/admin/list', authMiddleware, newsController.listAdmin.bind(newsController));
router.get('/admin/item/:id', authMiddleware, newsController.getByIdAdmin.bind(newsController));
router.put('/admin/:id', authMiddleware, newsController.update.bind(newsController));
router.delete('/admin/:id', authMiddleware, newsController.remove.bind(newsController));

router.post('/', authMiddleware, newsController.create.bind(newsController));
router.get('/:slug', newsController.getBySlug.bind(newsController));

module.exports = router;
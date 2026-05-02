const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/', authMiddleware, userController.getAll);
router.get('/:id', authMiddleware, userController.getById);

module.exports = router;
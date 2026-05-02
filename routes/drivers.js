const express = require('express');
const router = express.Router();
const driverController = require('../controllers/driverController');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/', driverController.getAll);
router.get('/:id', driverController.getById);
router.put('/:id', authMiddleware, driverController.update);

module.exports = router;
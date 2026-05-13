// const express = require('express');
// const router = express.Router();
// const driverController = require('../controllers/driverController');
// const authMiddleware = require('../middleware/authMiddleware');

// // Open routes (authentication optional)
// router.get('/', driverController.getAll);
// router.get('/stats', driverController.getStats);
// router.get('/:id', driverController.getById);

// // Protected routes
// router.post('/', authMiddleware, driverController.create);
// router.put('/:id', authMiddleware, driverController.update);
// router.delete('/:id', authMiddleware, driverController.delete);
// router.patch('/:id/toggle', authMiddleware, driverController.toggleAvailability);

// module.exports = router;
const express = require('express');
const router = express.Router();
const driverController = require('../controllers/driverController');
const authMiddleware = require('../middleware/authMiddleware');

// Open routes (authentication optional)
router.get('/', driverController.getAll.bind(driverController));
router.get('/:id', driverController.getById.bind(driverController));

// Protected routes
router.put('/:id', authMiddleware, driverController.update.bind(driverController));
router.delete('/:id', authMiddleware, driverController.delete.bind(driverController));

module.exports = router;
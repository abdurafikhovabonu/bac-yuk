const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);

// GET /api/orders
router.get('/', orderController.getAll.bind(orderController));

// GET /api/orders/my-proposals - Haydovchining takliflari
router.get('/my-proposals', orderController.getMyProposals.bind(orderController));

// GET /api/orders/driver-proposals - Haydovchining taklif qilganlari
router.get('/driver-proposals', orderController.getDriverProposals.bind(orderController));

// GET /api/orders/:id
router.get('/:id', orderController.getById.bind(orderController));

// POST /api/orders
router.post('/', orderController.create.bind(orderController));

// PUT /api/orders/:id
router.put('/:id', orderController.update.bind(orderController));

// DELETE /api/orders/:id
router.delete('/:id', orderController.delete.bind(orderController));

// POST /api/orders/:id/contract
router.post('/:id/contract', orderController.createContract.bind(orderController));

// POST /api/orders/:id/contract/accept
router.post('/:id/contract/accept', orderController.acceptContract.bind(orderController));

// POST /api/orders/:id/contract/message
router.post('/:id/contract/message', orderController.sendMessage.bind(orderController));

module.exports = router;
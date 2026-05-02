const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const authMiddleware = require('../middleware/authMiddleware');

// Barcha routelar auth middleware dan o'tishi kerak
router.use(authMiddleware);

// GET /api/orders - barcha buyurtmalar/yuklar
router.get('/', orderController.getAll);

// GET /api/orders/my-proposals - haydovchining takliflari
router.get('/my-proposals', orderController.getMyProposals);

// POST /api/orders - yangi buyurtma/yuk
router.post('/', orderController.create);

// GET /api/orders/:id - bitta buyurtma
router.get('/:id', orderController.getById);

// PUT /api/orders/:id - buyurtmani yangilash
router.put('/:id', orderController.update);

// DELETE /api/orders/:id - buyurtmani o'chirish
router.delete('/:id', orderController.delete);

// POST /api/orders/:id/assign-driver - haydovchi tayinlash
router.post('/:id/assign-driver', orderController.assignDriver);

// POST /api/orders/:id/contract - shartnoma tuzish
router.post('/:id/contract', orderController.createContract);

// POST /api/orders/:id/contract/accept - shartnomani qabul qilish
router.post('/:id/contract/accept', orderController.acceptContract);

// POST /api/orders/:id/contract/message - xabar yuborish
router.post('/:id/contract/message', orderController.sendMessage);

module.exports = router;
// const express = require('express');
// const router = express.Router();
// const userController = require('../controllers/userController');
// const authMiddleware = require('../middleware/authMiddleware');

// router.get('/', authMiddleware, userController.getAll);
// router.get('/:id', authMiddleware, userController.getById);

// module.exports = router;

const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);

router.get('/', userController.getAll.bind(userController));
router.get('/:id', userController.getById.bind(userController));
router.put('/:id/role', userController.updateRole.bind(userController));
router.delete('/:id', userController.delete.bind(userController));

module.exports = router;
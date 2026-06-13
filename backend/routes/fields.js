const express = require('express');
const router = express.Router();
const fieldController = require('../controllers/fieldController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware); // All field routes require authentication

router.get('/', fieldController.getFields);
router.post('/', fieldController.createField);
router.put('/:id', fieldController.updateField);
router.delete('/:id', fieldController.deleteField);

module.exports = router;

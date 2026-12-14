const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const {
  getActivites,
  createActivite,
  deleteActivite,
} = require('../controllers/activiteController');

router.get('/', auth(['admin', 'forfaitiste']), getActivites);
router.post('/', auth(['admin', 'forfaitiste']), createActivite);
router.delete('/:id', auth(['admin', 'forfaitiste']), deleteActivite);

module.exports = router;

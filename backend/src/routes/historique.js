const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const { getHistorique, clearHistorique } = require('../controllers/historiqueController');

router.get('/', auth(['admin', 'forfaitiste']), getHistorique);
router.delete('/', auth(['admin']), clearHistorique);

module.exports = router;

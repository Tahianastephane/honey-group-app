const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const {
  getDisponibilites,
  createDisponibilite,
  updateDisponibiliteStatut,
  deleteDisponibilite,
} = require('../controllers/disponibiliteController');

router.get('/', auth(['admin', 'forfaitiste']), getDisponibilites);
router.post('/', auth(['admin', 'forfaitiste']), createDisponibilite);
router.put('/:id/statut', auth(['admin', 'forfaitiste']), updateDisponibiliteStatut);
router.delete('/:id', auth(['admin', 'forfaitiste']), deleteDisponibilite);

module.exports = router;

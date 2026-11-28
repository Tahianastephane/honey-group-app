const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const {
  getRoomsByHotel,
  createRoom,
  updateRoom,
  deleteRoom,
  getSeasonsByHotel,
  createSeason,
  deleteSeason,
  getTarifs,
  createTarif,
  deleteTarif,
  updateSeason,
  updateTarif
} = require('../controllers/roomController');

// Chambres
router.get('/', auth(['admin', 'forfaitiste']), getRoomsByHotel);
router.post('/', auth(['admin']), createRoom);
router.put('/:id', auth(['admin']), updateRoom);
router.delete('/:id', auth(['admin']), deleteRoom);

// Saisons
router.get('/seasons', auth(['admin', 'forfaitiste']), getSeasonsByHotel);
router.post('/seasons', auth(['admin']), createSeason);
router.delete('/seasons/:id', auth(['admin']), deleteSeason);

// Tarifs
router.get('/tarifs', auth(['admin', 'forfaitiste']), getTarifs);
router.post('/tarifs', auth(['admin']), createTarif);
router.delete('/tarifs/:id', auth(['admin']), deleteTarif);

// Modifier 
router.put('/seasons/:id', auth(['admin', 'forfaitiste']), updateSeason);
router.put('/tarifs/:id', auth(['admin', 'forfaitiste']), updateTarif);




module.exports = router;

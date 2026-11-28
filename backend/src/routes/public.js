const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const {
  getPublicHotels,
  registerClient,
  createPublicReservation,
  getMyReservations,
  getAllReservations,
  updateReservationStatus,
} = require('../controllers/publicController');



router.get('/hotels', getPublicHotels);
router.post('/register-client', registerClient);

router.post('/reservations', auth(['client', 'admin', 'forfaitiste']), createPublicReservation);
router.get('/my-reservations', auth(['client', 'admin', 'forfaitiste']), getMyReservations);

router.get('/admin/reservations', auth(['admin', 'forfaitiste']), getAllReservations);
router.put('/admin/reservations/:id', auth(['admin', 'forfaitiste']), updateReservationStatus);

module.exports = router;

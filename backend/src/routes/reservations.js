const express = require('express');
const router = express.Router();
const reservationController = require('../controllers/reservationController');
const authMiddleware = require('../middlewares/auth');

const protect = typeof authMiddleware === 'function'
  ? authMiddleware()
  : (authMiddleware.verifyToken || authMiddleware.auth);

router.get('/', protect, reservationController.getReservations);
router.post('/', reservationController.createReservation);
router.patch('/:id/status', protect, reservationController.updateReservationStatus);

module.exports = router;

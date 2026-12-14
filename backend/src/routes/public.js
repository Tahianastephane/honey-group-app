const express = require('express');
const multer = require('multer');
const path = require('path');
const router = express.Router();
const auth = require('../middlewares/auth');
const { getPublicHotels, registerClient, createPublicReservation, getMyReservations, getAllReservations, updateReservationStatus } = require('../controllers/publicController');





const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../../uploads')),
  filename: (req, file, cb) => cb(null, `client-${Date.now()}${path.extname(file.originalname)}`),
});
const upload = multer({ storage });

router.post('/register', upload.single('photo'), registerClient);




router.get('/hotels', getPublicHotels);
router.post('/register-client', registerClient);

router.post('/reservations', auth(['client', 'admin', 'forfaitiste']), createPublicReservation);
router.get('/my-reservations', auth(['client', 'admin', 'forfaitiste']), getMyReservations);

router.get('/admin/reservations', auth(['admin', 'forfaitiste']), getAllReservations);
router.put('/admin/reservations/:id', auth(['admin', 'forfaitiste']), updateReservationStatus);

module.exports = router;

const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const auth = require('../middlewares/auth');
const { getPhotosByHotel, uploadHotelPhoto, setMainPhoto, deletePhoto } = require('../controllers/photoController');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, `hotel-${Date.now()}${path.extname(file.originalname)}`),
});
const upload = multer({ storage });

router.get('/', auth(['admin', 'forfaitiste']), getPhotosByHotel);
router.post('/', auth(['admin', 'forfaitiste']), upload.single('photo'), uploadHotelPhoto);
router.put('/:id/main', auth(['admin', 'forfaitiste']), setMainPhoto);
router.delete('/:id', auth(['admin', 'forfaitiste']), deletePhoto);

module.exports = router;

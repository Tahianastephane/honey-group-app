const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const { generateHotelDescription,
        searchHotelsWithAI,
        parseTarifsFromText,
        autoGenerateHotelRates,
        autoFillHotelInfo,
        generateHotelPhotoWithAI
 } = require('../controllers/aiController');


router.post('/generate-description', auth(['admin', 'forfaitiste']), generateHotelDescription);
router.post('/search', auth(['admin', 'forfaitiste']), searchHotelsWithAI);
router.post('/parse-tarifs', auth(['admin', 'forfaitiste']), parseTarifsFromText);
router.post('/auto-generate-rates', auth(['admin', 'forfaitiste']), autoGenerateHotelRates);
router.post('/auto-fill-hotel', auth(['admin', 'forfaitiste']), autoFillHotelInfo);
router.post('/generate-photo', auth(['admin', 'forfaitiste']), generateHotelPhotoWithAI);




module.exports = router;

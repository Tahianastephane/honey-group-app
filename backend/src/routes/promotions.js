const express = require('express');
const router = express.Router();
const promotionController = require('../controllers/promotionController');
const authMiddleware = require('../middlewares/auth');

// Récupère la fonction middleware quel que soit son nom (auth, verifyToken, ou export direct)
const protect = typeof authMiddleware === 'function' 
  ? authMiddleware() 
  : (authMiddleware.verifyToken || authMiddleware.auth);

router.get('/', protect, promotionController.getPromotions);
router.get('/hotel/:hotelId/active', protect, promotionController.getActivePromotionsByHotel);
router.post('/', protect, promotionController.createPromotion);
router.patch('/:id/toggle', protect, promotionController.togglePromotionActive);
router.delete('/:id', protect, promotionController.deletePromotion);

module.exports = router;

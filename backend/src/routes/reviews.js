const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const { getReviews, createReview, toggleApproveReview, deleteReview, replyToReview } = require('../controllers/reviewController');

router.get('/', auth(['admin', 'forfaitiste']), getReviews);
router.post('/', auth(['client', 'admin', 'forfaitiste']), createReview);
router.put('/:id/toggle', auth(['admin', 'forfaitiste']), toggleApproveReview);
router.delete('/:id', auth(['admin', 'forfaitiste']), deleteReview);
router.put('/:id/reply', auth(['admin', 'forfaitiste']), replyToReview);


module.exports = router;

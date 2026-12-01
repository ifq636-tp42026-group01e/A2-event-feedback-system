const express = require('express');
const router = express.Router();

const {
    submitFeedback,
    getMyFeedback,
    getFeedbackById,
    updateFeedback,
    deleteFeedback,
} = require('../controllers/feedbackController');
const { protect, requireRole } = require('../middleware/authMiddleware');
const { apiLimiter } = require('../middleware/rateLimiter');

// rate limit every route in this router (runs before protect)
router.use(apiLimiter);

router.post('/', protect, requireRole('attendee'), submitFeedback);
router.get('/mine', protect, requireRole('attendee'), getMyFeedback);
router.get('/:id', protect, requireRole('attendee'), getFeedbackById);
router.put('/:id', protect, requireRole('attendee'), updateFeedback);
router.delete('/:id', protect, requireRole('attendee'), deleteFeedback);

module.exports = router;

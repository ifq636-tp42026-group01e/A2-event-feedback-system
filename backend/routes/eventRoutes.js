const express = require('express');
const router = express.Router();

const {
    createEvent,
    getMyEvents,
    getOpenEvents,
    updateEventStatus,
    getEventById,
    getEventResults,
    updateRecurringSession,
} = require('../controllers/eventController');
const { protect, requireRole } = require('../middleware/authMiddleware');
const { apiLimiter } = require('../middleware/rateLimiter');

// rate limit every route in this router
// this runs before protect auth middleware
router.use(apiLimiter);

router.post('/', protect, requireRole('organiser'), createEvent);
router.get('/mine', protect, requireRole('organiser'), getMyEvents);
router.get('/open', protect, requireRole('attendee'), getOpenEvents);
router.get('/:id', protect, getEventById);
router.get('/:id/results', protect, requireRole('organiser'), getEventResults);
router.patch(
    '/:id/status',
    protect,
    requireRole('organiser'),
    updateEventStatus,
);
router.patch(
    '/:id/recurring-session',
    protect,
    requireRole('organiser'),
    updateRecurringSession,
);
module.exports = router;

const express = require('express');
const router = express.Router();

const { protect } = require('../middleware/authMiddleware');
const {
    getMyNotifications,
    getUnreadCount,
    markAsRead,
} = require('../controllers/notificationController');
const { apiLimiter } = require('../middleware/rateLimiter');

router.use(apiLimiter); // Apply rate limiting to all notification routes
router.get('/', protect, getMyNotifications);
router.get('/unread-count', protect, getUnreadCount);
router.patch('/:notificationId/read', protect, markAsRead);

module.exports = router;

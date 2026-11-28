const express = require('express');
const router = express.Router();


const { protect } = require('../middleware/authMiddleware');
const { getMyNotifications, getUnreadCount } = require('../controllers/notificationController');

router.get('/', protect, getMyNotifications);
router.get('/unread-count', protect, getUnreadCount);

module.exports = router;

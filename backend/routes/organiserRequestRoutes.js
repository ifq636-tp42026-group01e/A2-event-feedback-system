const express = require('express');
const router = express.Router();

const {
    createOrganiserRequest,
    getMyOrganiserRequest,
} = require('../controllers/organiserRequestController');
const { protect } = require('../middleware/authMiddleware');
const { apiLimiter } = require('../middleware/rateLimiter');

// rate limit every route in this router
router.use(apiLimiter);

router.post('/', protect, createOrganiserRequest);
router.get('/mine', protect, getMyOrganiserRequest);

module.exports = router;

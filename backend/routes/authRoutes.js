const express = require('express');
const { registerUser, loginUser } = require('../controllers/authController');
const { authLimiter, apiLimiter } = require('../middleware/rateLimiter');
const router = express.Router();

// general limit so successful sign-ups are capped
router.use(apiLimiter);
// stricter limit on login/register
router.use(authLimiter);

router.post('/register', registerUser);
router.post('/login', loginUser);

module.exports = router;

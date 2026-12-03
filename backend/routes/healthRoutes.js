const express = require('express');
const router = express.Router();

const { getHealth } = require('../controllers/healthController');

// no auth or rate limit as called by the alb
router.get('/', getHealth);

module.exports = router;

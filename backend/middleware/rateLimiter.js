const { rateLimit } = require('express-rate-limit');

// General limit for the API routers
// It's generous so normal use won't hit it
// It's mainly there so one client can't hammer the db
// 500 reqs per IP per 15 min before limit
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 500,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many requests, please try again later' },
});

// Stricter limit on login/register to slow down password guessing
// Successful requests don't count, so only failed attempts use it up
// 10 *unsuccessful* attempts per IP per 15 min before limit
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many failed attempts, please try again later' },
});

module.exports = { apiLimiter, authLimiter };

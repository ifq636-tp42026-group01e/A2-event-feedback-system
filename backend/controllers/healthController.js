const os = require('os');
const mongoose = require('mongoose');

// used by hte load balancer to check a given instance is working
const getHealth = (req, res) => {
    // if mongoose is connected, readState is 1 - no query needed
    const dbConnected = mongoose.connection.readyState === 1;

    // simple two state health check
    // either db is ok (200) or error (503)
    res.status(dbConnected ? 200 : 503).json({
        status: dbConnected ? 'ok' : 'error',
        db: dbConnected ? 'connected' : 'disconnected',
        instance: os.hostname(),
    });
};

module.exports = { getHealth };

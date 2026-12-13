const OrganiserRequest = require('../models/OrganiserRequest');
const MAX_REASON_LENGTH = 255;

const createOrganiserRequest = async (req, res) => {
    // only attendees can ask for Organiser role
    // organisers already have
    // admin role privilege > organiser
    if (!req.roleUser.canRequestOrganiser()) {
        return res
            .status(403)
            .json({ message: 'Only attendees can request organiser access' });
    }

    // blocks NoSQL injection, e.g. { "$ne": "" }
    const reason =
        typeof req.body.reason === 'string' ? req.body.reason.trim() : '';

    if (!reason) {
        return res.status(400).json({
            message: 'Validation fail',
            errors: { reason: 'Please give a reason' },
        });
    }
    if (reason.length > MAX_REASON_LENGTH) {
        return res.status(400).json({
            message: 'Validation fail',
            errors: {
                reason: `Must be ${MAX_REASON_LENGTH} characters or less`,
            },
        });
    }

    try {
        const pending = await OrganiserRequest.findOne({
            user: req.user._id,
            status: 'pending',
        });
        if (pending) {
            return res
                .status(409)
                .json({ message: 'Your request is still pending' });
        }

        const request = await OrganiserRequest.create({
            user: req.user._id,
            reason,
        });
        res.status(201).json(request);
    } catch (error) {
        // catches a double submit that gets past findOne
        if (error.code === 11000) {
            return res
                .status(409)
                .json({ message: 'Your request is still pending' });
        }
        res.status(500).json({ message: error.message });
    }
};

// latest request for the logged in user, or null if they've never asked
const getMyOrganiserRequest = async (req, res) => {
    try {
        const request = await OrganiserRequest.findOne({
            user: req.user._id,
        }).sort({ createdAt: -1 });

        res.json(request);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { createOrganiserRequest, getMyOrganiserRequest };

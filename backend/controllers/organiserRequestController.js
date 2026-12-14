const mongoose = require('mongoose');
const OrganiserRequest = require('../models/OrganiserRequest');
const EventBus = require('../events/EventBus');
const User = require('../models/User');
const EVENT_NAMES = require('../events/eventNames');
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

const STATUSES = ['pending', 'approved', 'rejected'];
// admin list, oldest first so requests are reviewed in the order they came in
// ?status=pending for the Requests page, no status returns all of them
const getOrganiserRequests = async (req, res) => {
    if (!req.roleUser.canReviewRequests()) {
        return res
            .status(403)
            .json({ message: 'Only admins can review organiser requests' });
    }

    const filter = {};
    const { status } = req.query;
    if (status !== undefined) {
        if (typeof status !== 'string' || !STATUSES.includes(status)) {
            return res.status(400).json({ message: 'Invalid status' });
        }
        filter.status = status;
    }

    try {
        const requests = await OrganiserRequest.find(filter)
            .populate('user', 'name email')
            .sort({ createdAt: 1 });
        res.json(requests);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const publishRequestDecided = (request) => {
    try {
        EventBus.getInstance()
            .publish(EVENT_NAMES.ORGANISER_REQUEST_DECIDED, {
                requestId: request._id.toString(),
                recipientId: request.user.toString(),
                decision: request.status,
                decisionReason: request.decisionReason,
            })
            .catch((error) => {
                console.error('[EventBus] publish failed:', error.message);
            });
    } catch (error) {
        console.error(
            '[EventBus] Error publishing request decided',
            error.message,
        );
    }
};

const DECISIONS = ['approved', 'rejected'];
// approve or reject a pending request
// approving also changes the user's role to organiser
const decideOrganiserRequest = async (req, res) => {
    if (!req.roleUser.canReviewRequests()) {
        return res
            .status(403)
            .json({ message: 'Only admins can review organiser requests' });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(404).json({ message: 'Request not found' });
    }

    const { decision } = req.body;

    const decisionReason =
        typeof req.body.decisionReason === 'string'
            ? req.body.decisionReason.trim()
            : '';

    if (decisionReason.length > MAX_REASON_LENGTH) {
        return res.status(400).json({
            message: 'Validation fail',
            errors: {
                decisionReason: `Must be ${MAX_REASON_LENGTH} characters or less`,
            },
        });
    }

    if (typeof decision !== 'string' || !DECISIONS.includes(decision)) {
        return res.status(400).json({
            message: 'Validation fail',
            errors: { decision: 'Decision must be approved or rejected' },
        });
    }

    try {
        const organiserUpdate = {
            status: decision,
            decidedBy: req.user._id,
            decidedAt: new Date(),
        };

        if (decision === 'rejected' && decisionReason !== '') {
            organiserUpdate.decisionReason = decisionReason;
        }
        // only matches if it's still pending, so the check and the update happen in one step
        const request = await OrganiserRequest.findOneAndUpdate(
            { _id: req.params.id, status: 'pending' },
            organiserUpdate,
            { new: true },
        );

        if (!request) {
            // work out if it doesn't exist or was already decided
            const existing = await OrganiserRequest.findById(req.params.id);
            if (!existing) {
                return res.status(404).json({ message: 'Request not found' });
            }
            return res.status(409).json({
                message: `This request has already been ${existing.status}`,
            });
        }

        if (decision === 'approved') {
            try {
                await User.findByIdAndUpdate(request.user, {
                    role: 'organiser',
                });
            } catch (error) {
                // no transaction, so put the request back to pending
                await OrganiserRequest.findByIdAndUpdate(request._id, {
                    status: 'pending',
                    $unset: { decidedBy: 1, decidedAt: 1 },
                });
                throw error;
            }
        }

        // could add an optional notification to the user here
        publishRequestDecided(request);
        res.json(request);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    createOrganiserRequest,
    getMyOrganiserRequest,
    getOrganiserRequests,
    decideOrganiserRequest,
};

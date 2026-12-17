const Event = require('../models/Event');
const Feedback = require('../models/Feedback');
const mongoose = require('mongoose');
const EventBus = require('../events/EventBus');
const EVENT_NAMES = require('../events/eventNames');
const EventFilter = require('../utils/EventFilter');

const createEvent = async (req, res) => {
    const {
        title,
        description,
        location,
        startDate,
        endDate,
        tags,
        recurrence,
    } = req.body;

    const errors = {};

    if (!title || !title.trim()) {
        errors.title = 'Title is required';
    } else if (title.length > 100) {
        errors.title = 'Title must be less than 100 characters';
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (!startDate || isNaN(start)) {
        errors.startDate = 'Start date and time is required';
    }
    if (!endDate || isNaN(end)) {
        errors.endDate = 'End date and time is required';
    } else if (!errors.startDate && end <= start) {
        errors.endDate = 'End must be after start';
    }

    if (Object.keys(errors).length > 0) {
        return res.status(400).json({ message: 'Validation failed', errors });
    }
    const normalisedTags = Array.isArray(tags)
        ? [
              ...new Set(
                  tags
                      .map((t) => String(t).trim().toLowerCase())
                      .filter(Boolean),
              ),
          ]
        : [];
    const normalisedRecurrence = {
        enabled: Boolean(recurrence?.enabled),
        frequency: recurrence?.frequency || 'none',
        interval: recurrence?.interval ? Number(recurrence.interval) : 1,
        endDate: recurrence?.endDate ? new Date(recurrence.endDate) : null,
    };
    if (
        normalisedRecurrence.enabled &&
        normalisedRecurrence.endDate &&
        !isNaN(normalisedRecurrence.endDate) &&
        normalisedRecurrence.endDate <= start
    ) {
        errors.recurrenceEndDate = 'Recurrence end must be after start date';
    }
    if (Object.keys(errors).length > 0) {
        return res.status(400).json({ message: 'Validation failed', errors });
    }

    try {
        const event = await Event.create({
            title: title.trim(),
            description,
            location,
            startDate: start,
            endDate: end,
            organiser: req.user._id,
            tags: normalisedTags,
            recurrence: normalisedRecurrence,
        });
        res.status(201).json(event);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// only the logged in organisers events
const getMyEvents = async (req, res) => {
    try {
        const events = await Event.find({ organiser: req.user._id }).sort({
            startDate: -1,
        });
        const filter = new EventFilter(events);
        if (req.query.tags) {
            String(req.query.tags)
                .split(',')
                .forEach((tag) => filter.addTag(tag));
        }
        const filteredEvents = filter.apply();
        res.json(filteredEvents);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// events attendees can leave feedback on right now
const getOpenEvents = async (req, res) => {
    try {
        // sorting by endDate is the same as sorting by closesAt (end + 240h)
        const events = await Event.find({ status: 'open' }).sort({
            endDate: 1,
        });

        // use the model method so the window rule is only written in one place
        const openEvents = events.filter((event) => event.isFeedbackOpen());
        const filter = new EventFilter(openEvents);
        if (req.query.tags) {
            String(req.query.tags)
                .split(',')
                .forEach((tag) => filter.addTag(tag));
        }
        // run matches across all events keeping only events with active tags
        const filteredOpenEvents = filter.apply();
        res.json(filteredOpenEvents);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// get single event for feedback form
const getEventById = async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(404).json({ message: 'Event not found' });
    }

    try {
        const event = await Event.findById(req.params.id);

        // drafts only visible to organiser
        if (
            !event ||
            (event.status === 'draft' && !event.organiser.equals(req.user._id))
        ) {
            return res.status(404).json({ message: 'Event not found' });
        }

        res.json(event);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const publishEventOpened = (event) => {
    try {
        EventBus.getInstance()
            .publish(EVENT_NAMES.EVENT_OPENED, {
                eventId: event._id.toString(),
                eventTitle: event.title,
            })
            .catch((error) => {
                console.error('[EventBus] publish failed:', error.message);
            });
    } catch (error) {
        console.error(
            '[EventBus] Error publishing event opened:',
            error.message,
        );
    }
};

const updateEventStatus = async (req, res) => {
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(404).json({ message: 'Event not found' });
    }

    try {
        const event = await Event.findById(req.params.id);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }

        if (!event.organiser.equals(req.user._id)) {
            return res
                .status(403)
                .json({ message: 'You can only change your own events' });
        }

        // only draft -> open and open -> closed are allowed
        const allowedNext = { draft: 'open', open: 'closed' };
        if (allowedNext[event.status] !== status) {
            return res.status(400).json({
                message: `Can't change status from ${event.status} to ${status}`,
            });
        }

        if (status === 'open' && Date.now() >= event.closesAt.getTime()) {
            return res.status(400).json({
                message:
                    'The feedback window for this event has already passed',
            });
        }

        if (status === 'open' && Date.now() <= event.startDate.getTime()) {
            return res.status(400).json({
                message:
                    "This event hasn't started yet, so feedback cannot be opened",
            });
        }

        event.status = status;
        await event.save();
        if (status === 'open') {
            publishEventOpened(event);
        }
        res.json(event);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// results for one of the organiser's events, worked out on each request (not stored)
const getEventResults = async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(404).json({ message: 'Event not found' });
    }

    try {
        const event = await Event.findById(req.params.id);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }

        if (!event.organiser.equals(req.user._id)) {
            return res.status(403).json({
                message: 'You can only view results for your own events',
            });
        }

        // newest first, _id contains the time it was created
        const feedback = await Feedback.find({ event: event._id })
            .populate('user', 'name')
            .sort({ _id: -1 });

        let total = 0;
        const breakdown = { Yes: 0, Partly: 0, No: 0 };
        const responses = [];

        for (const item of feedback) {
            total += item.rating;
            breakdown[item.metExpectations] += 1;

            // name is replaced here so it never reaches the browser
            responses.push({
                _id: item._id,
                name: item.anonymous ? 'Anonymous' : item.user.name,
                rating: item.rating,
                metExpectations: item.metExpectations,
                workedWell: item.workedWell,
                improve: item.improve,
            });
        }

        res.json({
            event,
            count: feedback.length,
            // raw average, the page rounds it
            average: feedback.length > 0 ? total / feedback.length : null,
            breakdown,
            responses,
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// update a single session or all upcoming sessions of a recurring event
const updateRecurringSession = async (req, res) => {
    try {
        const {
            action = 'edit',
            occurrenceDate,
            scope = 'single',
            updates = {},
        } = req.body;

        if (
            !['edit', 'cancel'].includes(action) ||
            !['single', 'upcoming'].includes(scope)
        ) {
            return res.status(400).json({ message: 'Invalid action or scope' });
        }

        if (!occurrenceDate) {
            return res
                .status(400)
                .json({ message: 'Occurrence date is required' });
        }

        const event = await Event.findById(req.params.id);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }

        const userId = req.user._id || req.user.id;
        if (event.organiser.toString() !== userId.toString()) {
            return res
                .status(403)
                .json({ message: 'Not authorised to modify this event' });
        }

        const parsedDate = new Date(occurrenceDate);
        if (Number.isNaN(parsedDate.getTime())) {
            return res.status(400).json({ message: 'Invalid occurrence date' });
        }

        const targetDay = parsedDate.toISOString().slice(0, 10);
        event.cancelledDates = Array.isArray(event.cancelledDates)
            ? event.cancelledDates
            : [];
        event.sessionOverrides = Array.isArray(event.sessionOverrides)
            ? event.sessionOverrides
            : [];

        if (action === 'cancel') {
            if (scope === 'single') {
                if (!event.cancelledDates.includes(targetDay)) {
                    event.cancelledDates.push(targetDay);
                }
            } else if (scope === 'upcoming') {
                const cutoffDate = new Date(parsedDate);
                cutoffDate.setDate(cutoffDate.getDate() - 1);
                event.recurrence = {
                    ...event.recurrence,
                    endDate: cutoffDate,
                };
            }
        } else if (action === 'edit') {
            if (scope === 'single') {
                const idx = event.sessionOverrides.findIndex(
                    (item) =>
                        String(item.occurrenceDate || item.date || '').slice(
                            0,
                            10,
                        ) === targetDay,
                );
                const overrideDoc = { occurrenceDate: targetDay, ...updates };
                if (idx !== -1) {
                    event.sessionOverrides[idx] = {
                        ...event.sessionOverrides[idx],
                        ...overrideDoc,
                    };
                } else {
                    event.sessionOverrides.push(overrideDoc);
                }
            } else if (scope === 'upcoming') {
                if (updates.title !== undefined) event.title = updates.title;
                if (updates.description !== undefined)
                    event.description = updates.description;
                if (updates.location !== undefined)
                    event.location = updates.location;
                if (updates.tags !== undefined) event.tags = updates.tags;
                if (updates.recurrence !== undefined) {
                    event.recurrence = {
                        ...event.recurrence,
                        ...updates.recurrence,
                    };
                }
            }
        }

        await event.save();
        return res.json(event);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

module.exports = {
    createEvent,
    getMyEvents,
    getOpenEvents,
    getEventById,
    updateEventStatus,
    getEventResults,
    updateRecurringSession,
};

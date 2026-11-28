const mongoose = require('mongoose');
const EventBus = require('../events/EventBus');
const Notification = require('../models/Notification');

const getMyNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({
            recipient: req.user._id
        })
            .sort({ createdAt: -1 })
            .limit(50)
            .populate('event', 'title')
            .lean();

        return res.json(notifications);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getUnreadCount = async (req, res) => {
    try {
        const count = await Notification.countDocuments({
            recipient: req.user._id,
            read: false
        });
        return res.json({ count });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const markAsRead = async (req, res) => {
    try {
        const { notificationId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(notificationId)) {
            return res.status(404).json({
                message: 'Notification not found'
            });
        }
        const notification = await Notification.findById(notificationId);

        if (!notification) {
            return res.status(404).json({ message: 'Notification not found' });
        } else if (
            notification.recipient.toString() !== req.user._id.toString()
        ) {
            return res.status(403).json({
                message: 'You can only update your own notifications'
            });
        }
        if (!notification.read) {
            notification.read = true;
            await notification.save();
        }
        return res.status(200).json(notification);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

module.exports = { getMyNotifications, getUnreadCount, markAsRead };

const mongoose = require('mongoose');
const NOTIFICATION_TYPES = require('../notifications/notificationTypes');

const notificationSchema = new mongoose.Schema(
    {
        recipient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        type: {
            type: String,
            required: true,
            enum: Object.values(NOTIFICATION_TYPES),
        },
        message: { type: String, required: true, trim: true, maxlength: 300 },
        event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
        read: { type: Boolean, default: false },
    },
    { timestamps: true },
);

notificationSchema.index({ recipient: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);

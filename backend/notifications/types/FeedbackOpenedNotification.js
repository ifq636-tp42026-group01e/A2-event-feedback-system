const BaseNotification = require('../BaseNotification');
const NOTIFICATION_TYPES = require('../notificationTypes');

class FeedbackOpenedNotification extends BaseNotification {
    constructor(payload) {
        super(payload);
    }

    getRecipient() {
        return this.payload.recipientId;
    }

    buildMessage() {
        const { eventTitle } = this.payload;

        return `Feedback is now open for "${eventTitle}"`;
    }

    getType() {
        return NOTIFICATION_TYPES.FEEDBACK_OPENED;
    }
}

module.exports = FeedbackOpenedNotification;

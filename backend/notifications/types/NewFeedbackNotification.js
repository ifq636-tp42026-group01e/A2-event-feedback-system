const BaseNotification = require('../BaseNotification');
const NOTIFICATION_TYPES = require('../notificationTypes');

class NewFeedbackNotification extends BaseNotification {

    constructor (payload) {
        super(payload);
    }

    getRecipient () {
        return this.payload.organiserId;
    }

    buildMessage () {
        const { eventTitle, anonymous } = this.payload;

        return anonymous
            ? `New anonymous feedback received for "${eventTitle}"`
            : `New feedback received for "${eventTitle}"`;
    }

    getType () {
        return NOTIFICATION_TYPES.NEW_FEEDBACK;
    }
}

module.exports = NewFeedbackNotification;

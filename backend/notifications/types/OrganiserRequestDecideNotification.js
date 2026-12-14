const BaseNotification = require('../BaseNotification');
const NOTIFICATION_TYPES = require('../notificationTypes');

class OrganiserRequestDecideNotification extends BaseNotification {
    constructor(payload) {
        super(payload);
    }

    getRecipient() {
        return this.payload.recipientId;
    }

    buildMessage() {
        const { decision, decisionReason } = this.payload;

        if (decision === 'approved') {
            return 'Your organiser request was approved. Log out and back in to start creating events.';
        }
        let message = 'Your organiser request was rejected.';

        if (decisionReason) {
            message += ` Reason: ${decisionReason}`;
        }

        return message;
    }

    getType() {
        return NOTIFICATION_TYPES.REQUEST_DECIDED;
    }
}

module.exports = OrganiserRequestDecideNotification;

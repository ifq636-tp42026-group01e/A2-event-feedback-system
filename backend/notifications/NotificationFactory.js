const NewFeedbackNotification = require('./types/NewFeedbackNotification');
const NOTIFICATION_TYPES = require('./notificationTypes');

class NotificationFactory {
    static #types = {
        [NOTIFICATION_TYPES.NEW_FEEDBACK]: NewFeedbackNotification,
    };

    static create(type, payload) {
        const NotificationClass = NotificationFactory.#types[type];

        if (!NotificationClass) {
            throw new TypeError(`Unknown notification type: ${type}`);
        }
        return new NotificationClass(payload);
    }
}

module.exports = NotificationFactory;

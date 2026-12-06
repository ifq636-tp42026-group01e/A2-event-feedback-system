const NewFeedbackNotification = require('./types/NewFeedbackNotification');
const FeedbackOpenedNotification = require('./types/FeedbackOpenedNotification');
const NOTIFICATION_TYPES = require('./notificationTypes');

class NotificationFactory {
    static #types = {
        [NOTIFICATION_TYPES.NEW_FEEDBACK]: NewFeedbackNotification,
        [NOTIFICATION_TYPES.FEEDBACK_OPENED]: FeedbackOpenedNotification,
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

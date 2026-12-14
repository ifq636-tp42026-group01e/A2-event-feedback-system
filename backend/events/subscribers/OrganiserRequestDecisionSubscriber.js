const Subscriber = require('../Subscriber');
const NotificationFactory = require('../../notifications/NotificationFactory');
const NOTIFICATION_TYPES = require('../../notifications/notificationTypes');
const InAppSender = require('../../notifications/senders/InAppSender');
const LoggingSender = require('../../notifications/senders/LoggingSender');
const RetryingSender = require('../../notifications/senders/RetryingSender');

class OrganiserRequestDecisionSubscriber extends Subscriber {
    #sender = null;
    constructor(
        sender = new RetryingSender(new LoggingSender(new InAppSender())),
    ) {
        super();
        this.#sender = sender;
    }

    async update(payload) {
        const notification = NotificationFactory.create(
            NOTIFICATION_TYPES.REQUEST_DECIDED,
            payload,
        );
        await this.#sender.send(notification);
    }
}

module.exports = OrganiserRequestDecisionSubscriber;

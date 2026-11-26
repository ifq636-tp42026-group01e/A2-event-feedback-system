const Subscriber = require('../Subscriber');
const NotificationFactory = require('../../notifications/NotificationFactory');
const NOTIFICATION_TYPES = require('../../notifications/notificationTypes');
const InAppSender = require('../../notifications/senders/InAppSender');
const LoggingSender = require('../../notifications/senders/LoggingSender');
const RetryingSender = require('../../notifications/senders/RetryingSender');

class NewFeedbackSubscriber extends Subscriber {
    #sender = null;
    constructor (
        sender = new RetryingSender(new LoggingSender(new InAppSender()))
    ) {
        super();
        this.#sender = sender;
    }

    async update (payload) {
        const notification = NotificationFactory.create(NOTIFICATION_TYPES.NEW_FEEDBACK, payload)
        await this.#sender.send(notification);
        // console.log(
        //     `[NewFeedbackSubscriber] New feedback for "${payload.eventTitle}" → notify organiser ${payload.organiserId}`
        // );
    }
}

module.exports = NewFeedbackSubscriber;

const Subscriber = require('../Subscriber');
const NotificationFactory = require('../../notifications/NotificationFactory');
const NOTIFICATION_TYPES = require('../../notifications/notificationTypes');
const InAppSender = require('../../notifications/senders/InAppSender');
const LoggingSender = require('../../notifications/senders/LoggingSender');
const RetryingSender = require('../../notifications/senders/RetryingSender');
const User = require('../../models/User');

class EventOpenedSubscriber extends Subscriber {
    #sender = null;
    constructor(
        sender = new RetryingSender(new LoggingSender(new InAppSender())),
    ) {
        super();
        this.#sender = sender;
    }

    async update(payload) {
        const attendees = await User.find({ role: 'attendee' })
            .select('_id')
            .lean();
        if (!attendees.length) {
            return;
        }

        await Promise.allSettled(
            [...attendees].map(async (attendee) => {
                const notification = NotificationFactory.create(
                    NOTIFICATION_TYPES.FEEDBACK_OPENED,
                    { ...payload, recipientId: attendee._id },
                );
                return this.#sender.send(notification);
            }),
        );
    }
}

module.exports = EventOpenedSubscriber;

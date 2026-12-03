const EventBus = require('./EventBus');
const NewFeedbackSubscriber = require('./subscribers/NewFeedbackSubscriber');
const EVENT_NAMES = require('./eventNames');

const SUBSCRIPTIONS = [
    [EVENT_NAMES.FEEDBACK_SUBMITTED, NewFeedbackSubscriber],
    // ['event.opened', Eve]
];

function registerSubscribers() {
    const bus = EventBus.getInstance();
    for (const [eventName, SubscriberClass] of SUBSCRIPTIONS) {
        bus.subscribe(eventName, new SubscriberClass());
    }
}

module.exports = registerSubscribers;

const Subscriber = require("../Subscriber");

class NewFeedbackSubscriber extends Subscriber {

    update(payload) {
        console.log(`[New FeedbackSubscriber] New feedback for "${payload.eventTitle}" → notify organiser ${payload.organiserId}`)
    }
}

module.exports = NewFeedbackSubscriber
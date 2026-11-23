const Subscriber = require("../Subscriber");

class NewFeedbackSubscriber extends Subscriber {

    update(payload) {
        console.log(`[NewFeedbackSubscriber] New feedback for "${payload.eventTitle}" → notify organiser ${payload.organiserId}`)
    }
}

module.exports = NewFeedbackSubscriber
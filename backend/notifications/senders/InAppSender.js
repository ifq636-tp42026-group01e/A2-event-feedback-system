const Notification = require('../../models/Notification');
const Sender = require('./Sender');

class InAppSender extends Sender {
    constructor() {
        super();
    }

    async send(notification) {
        return await Notification.create(notification.toDocument());
    }
}

module.exports = InAppSender;

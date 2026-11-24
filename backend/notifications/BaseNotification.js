class BaseNotification {
    constructor (payload) {
        if (new.target === BaseNotification) {
            throw new Error('Cannot instantiate BaseNotification class');
        }
        this.payload = payload;
    }

    getRecipient () {
        throw new Error(`${this.constructor.name} must implement method()`);
    }

    buildMessage () {
        throw new Error(`${this.constructor.name} must implement method()`);
    }

    getType () {
        throw new Error(`${this.constructor.name} must implement method()`);
    }

    toDocument () {
        return {
            recipient: this.getRecipient(),
            type: this.getType(),
            message: this.buildMessage(),
            event: this.payload.eventId,
        };
    }
}

module.exports = BaseNotification;

class Sender {
    constructor() {
        if (new.target === Sender) {
            throw new Error('Cannot instantiate Sender class');
        }
    }

    async send(notification) {
        throw new Error(`${this.constructor.name} must implement method()`);
    }
}

module.exports = Sender;

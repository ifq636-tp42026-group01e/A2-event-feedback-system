class Subscriber {
    constructor() {
        if (new.target === Subscriber) {
            throw new Error('Cannot instantiate Subscriber class');
        }
    }

    async update(payload) {
        throw new Error(`${this.constructor.name} must implement update()`);
    }
}

module.exports = Subscriber;

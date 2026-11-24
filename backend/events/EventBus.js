const Subscriber = require('./Subscriber');

class EventBus {
    static #instance = null;
    #subscribers = new Map();

    constructor () {
        if (EventBus.#instance) throw new Error('Use getInstance()');
    }

    static getInstance () {
        if (!EventBus.#instance) EventBus.#instance = new EventBus();
        return EventBus.#instance;
    }

    subscribe (eventName, subscriber) {
        if (!(subscriber instanceof Subscriber))
            throw new TypeError('subscribe() expects an instance of Subscriber');

        if (!this.#subscribers.has(eventName)) {
            this.#subscribers.set(eventName, new Set());
        }
        this.#subscribers.get(eventName).add(subscriber);
    }

    async publish (eventName, payload) {
        const subscribers = this.#subscribers.get(eventName);

        if (!subscribers) {
            return;
        }

        // for (const subscriber of subscribers) {
        //     try {
        //         await subscriber.update(payload);
        //     } catch (error) {
        //         console.error(
        //             `[EventBus] ${eventName} subscriber failed:`,
        //             error.message
        //         );
        //     }
        // }
        const results = await Promise.allSettled(
            [...subscribers].map(async subscriber => subscriber.update(payload))
        );

        results.forEach(result => {
            if (result.status === 'rejected') {
                console.error(
                    `[EventBus] ${eventName} subscriber failed:`,
                    result.reason?.message
                );
            }
        });
    }
}

module.exports = EventBus;

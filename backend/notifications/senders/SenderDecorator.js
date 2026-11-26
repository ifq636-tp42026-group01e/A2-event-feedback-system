const Sender = require('./Sender');

class SenderDecorator extends Sender {
    #inner = null;

    constructor (inner) {
        if (new.target === SenderDecorator) {
            throw new Error('Cannot instantiate SenderDecorator class');
        }
        super();
        
        if(!(inner instanceof Sender)) {
            throw new TypeError('expects a Sender to wrap')
        }

        this.#inner = inner;
    }

    getInner() {
        return this.#inner;
    }

    async send(notification) {
        return this.#inner.send(notification);
    }
}

module.exports = SenderDecorator

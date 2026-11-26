const SenderDecorator = require('./SenderDecorator');

class RetryingSender extends SenderDecorator {
    #retries = null;
    #delaysMs = null;

    constructor (inner, { retries = 2, delaysMs = 100 } = {}) {
        super(inner);
        this.#retries = retries;
        this.#delaysMs = delaysMs;
    }

    async send (notification) {
        let lastError;

        for (attempt = 1; attempt <= this.#retries; attempt++) {
            try {
                return await super.send(notification);
            } catch (error) {
                lastError = error;
                if (attempt <= this.#retries) {
                    console.warn(
                        `[Retryingsender] attempt ${attempt} failed, retyring...`
                    );
                }

                throw lastError;
            }
        }
    }
}

module.exports = RetryingSender;

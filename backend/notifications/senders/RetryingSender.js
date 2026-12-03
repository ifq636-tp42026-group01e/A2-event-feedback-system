const SenderDecorator = require('./SenderDecorator');

class RetryingSender extends SenderDecorator {
    #retries = null;
    #delayMs = null;

    constructor(inner, { retries = 2, delayMs = 100 } = {}) {
        super(inner);
        this.#retries = retries;
        this.#delayMs = delayMs;
    }

    async send(notification) {
        let lastError;

        for (let attempt = 1; attempt <= this.#retries + 1; attempt++) {
            try {
                return await super.send(notification);
            } catch (error) {
                lastError = error;
                if (attempt <= this.#retries) {
                    console.warn(
                        `[RetryingSender] attempt ${attempt} failed, retrying...`,
                    );

                    await new Promise((resolve) =>
                        setTimeout(resolve, this.#delayMs),
                    );
                }
            }
        }

        throw lastError;
    }
}

module.exports = RetryingSender;

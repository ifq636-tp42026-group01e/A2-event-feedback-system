const SenderDecorator = require('./SenderDecorator');

class LoggingSender extends SenderDecorator {
    async send(notification) {
        const start = Date.now();
        try {
            const result = await super.send(notification);
            console.log(
                `[LoggingSender] sent ${notification.getType()} to ${notification.getRecipient()} in ${
                    Date.now() - start
                }ms`,
            );
            return result;
        } catch (error) {
            console.error(
                `[LoggingSender] failed to send ${notification.getType()} to ${notification.getRecipient()}: ${
                    error.message
                }`,
            );
            throw error;
        }
    }
}

module.exports = LoggingSender;

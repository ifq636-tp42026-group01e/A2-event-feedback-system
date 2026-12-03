const { expect } = require('chai');
const Subscriber = require('../events/Subscriber');

describe('Subscriber (abstract base class)', () => {
    it('cannot be instantiated', () => {
        expect(() => new Subscriber()).to.throw(
            Error,
            'Cannot instantiate Subscriber class',
        );
    });

    it('throws if a subclass does not implement update()', async () => {
        class IncompleteClass extends Subscriber {}
        const sub = new IncompleteClass();
        let error;

        try {
            await sub.update({});
        } catch (e) {
            error = e;
        }

        expect(error).to.be.instanceOf(Error);
        expect(error.message).to.include('must implement update()');
    });
});

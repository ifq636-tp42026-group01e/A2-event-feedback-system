const { expect } = require('chai');
const sinon = require('sinon');
const EventBus = require('../events/EventBus');
const Subscriber = require('../events/Subscriber');
const { afterEach } = require('mocha');

describe('EventBus (Singleton + Observer)', () => {
    afterEach(() => sinon.restore());

    it('rejects an object that is not an instance of Subscriber instance', () => {
        const bus = EventBus.getInstance();
        const fake = { update () {} };

        expect(() => bus.subscribe('test.noSubscriber', fake)).to.throw(
            TypeError,
            'subscribe() expects an instance of Subscriber'
        );
        expect(() => bus.subscribe('test.invalid', {})).to.throw(
            TypeError,
            'subscribe() expects an instance of Subscriber'
        );
        expect(() => bus.subscribe('test.invalid', null)).to.throw(TypeError);
    });

    it('getInstance() always returns the same instance', () => {
        expect(EventBus.getInstance()).to.equal(EventBus.getInstance());
    });

    it('calls update() on a subscriber with the published payload', async () => {
        class Spy extends Subscriber {
            async update () {}
        }
        const sub = new Spy();
        const spy = sinon.spy(sub, 'update');

        EventBus.getInstance().subscribe('test.payload', sub);
        await EventBus.getInstance().publish('test.payload', { msg: 'hello' });

        expect(spy.calledOnceWith({ msg: 'hello' })).to.equal(true);
    });

    it('a abstract class cannot be instatiated', () => {
        expect(() => new Subscriber()).to.throw(
            Error,
            'Cannot instantiate Subscriber class'
        );
    });

    it('abstract class method not implemented', async () => {
        class IncompleteClass extends Subscriber {}
        const sub = new IncompleteClass();

        try {
            await sub.update({});
        } catch (e) {
            error = e;
        }

        expect(error).to.be.instanceOf(Error);
        expect(error.message).to.include('must implement update()');
    });

    it('error instantiating EventBus class directly', () => {
        Event;
        expect(() => new EventBus()).to.throw(Error, 'Use getInstance()');
    });
});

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

    it('one publish many subscribers', async () => {
        class SpyA extends Subscriber {
            async update () {}
        }
        class SpyB extends Subscriber {
            async update () {}
        }
        const subA = new SpyA();
        const subB = new SpyB();
        const spyA = sinon.spy(subA, 'update');
        const spyB = sinon.spy(subB, 'update');

        const bus = EventBus.getInstance();
        bus.subscribe('test.manySubscribers', subA);
        bus.subscribe('test.manySubscribers', subB);
        await bus.publish('test.manySubscribers', { msg: 'hello' });

        expect(spyA.calledOnceWith({ msg: 'hello' })).to.equal(true);
        expect(spyB.calledOnceWith({ msg: 'hello' })).to.equal(true);
    });

    it('a failing subscriber will not stop publishing to other subscribers', async () => {
        class FailingSubscriber extends Subscriber {
            update () {
                throw new Error('boom');
            }
        }
        class WorkingSubscriber extends Subscriber {
            async update () {}
        }
        const failing = new FailingSubscriber();
        const working = new WorkingSubscriber();
        const spy = sinon.spy(working, 'update');

        const bus = EventBus.getInstance();
        bus.subscribe('test.failing', failing);
        bus.subscribe('test.failing', working);

        const errorStub = sinon.stub(console, 'error');
        await bus.publish('test.failing', { n: 1 });
        errorStub.restore();

        expect(spy.calledOnce).to.equal(true);
        expect(errorStub.calledOnce).to.equal(true);
        expect(errorStub.firstCall.args[0]).to.include('test.failing');
        expect(errorStub.firstCall.args[1]).to.include('boom');
    });

    it('publish event with no subscribers, resolves without errors', async () => {
        const bus = EventBus.getInstance();
        const result = await bus.publish('test.noSubscriber', { n: 1 });
        expect(result).to.equal(undefined);
    });

    it('does not notify subscribers of a different event', async () => {
        class TestSubscriber extends Subscriber {
            update () {}
        }

        const subEventSubA = new TestSubscriber();
        const subEventSubB = new TestSubscriber();
        const spyA = sinon.spy(subEventSubA, 'update');
        const spyB = sinon.spy(subEventSubB, 'update');

        const bus = EventBus.getInstance();
        bus.subscribe('test.a', subEventSubA);
        bus.subscribe('test.b', subEventSubB);

        await bus.publish('test.a', { n: 1 });
        expect(spyA.calledOnce).to.equal(true);
        expect(spyB.called).to.equal(false);
    });
});

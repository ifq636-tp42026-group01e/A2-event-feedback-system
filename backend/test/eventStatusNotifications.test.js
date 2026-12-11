const { expect } = require('chai');
const sinon = require('sinon');
const mongoose = require('mongoose');
const Event = require('../models/Event');
const { updateEventStatus } = require('../controllers/eventController');
const EventBus = require('../events/EventBus');
const EVENT_NAMES = require('../events/eventNames');

const mockRes = () => {
    const res = {};
    res.status = sinon.stub().returns(res);
    res.json = sinon.stub().returns(res);

    return res;
};

// User document has both _id and id
const makeUser = (id) => ({ _id: new mongoose.Types.ObjectId(id), id });

describe('updateEventStatus()', () => {
    afterEach(() => {
        sinon.restore();
    });

    it('publishes event.opened with the event id and title when the draft is opened (FR-N1 AC1)', async () => {
        const organiser = makeUser(new mongoose.Types.ObjectId().toString());

        const fakeEvent = {
            _id: new mongoose.Types.ObjectId(),
            title: 'Test Event Submitted',
            status: 'draft',
            save: sinon.stub().resolves(),
            organiser: organiser._id,
            closesAt: new Date(Date.now() + 1000000), // 1000 seconds in the future
            startDate: new Date(Date.now() - 1000000), // 1000 seconds ago
        };

        const req = {
            user: organiser,
            params: { id: fakeEvent._id.toString() },
            body: { status: 'open' },
        };

        const findEventStub = sinon.stub(Event, 'findById').resolves(fakeEvent);

        const publishStub = sinon
            .stub(EventBus.getInstance(), 'publish')
            .resolves();

        const res = mockRes();

        await updateEventStatus(req, res);

        expect(findEventStub.calledWith(req.params.id)).to.equal(true);
        expect(publishStub.calledOnce).to.equal(true);
        expect(publishStub.calledOnceWith(EVENT_NAMES.EVENT_OPENED)).to.equal(
            true,
        );
        expect(res.status.called).to.equal(false);
        expect(publishStub.firstCall.args[1]).to.deep.equal({
            eventId: fakeEvent._id.toString(),
            eventTitle: fakeEvent.title,
        });
        expect(findEventStub.calledOnce).to.equal(true);
        expect(fakeEvent.save.calledOnce).to.equal(true);
        expect(fakeEvent.status).to.equal('open');
        expect(res.json.calledWith(fakeEvent)).to.equal(true);
    });

    it('does not publish when an open event is closed (FR-N1 AC4)', async () => {
        const organiser = makeUser(new mongoose.Types.ObjectId().toString());

        const fakeEvent = {
            _id: new mongoose.Types.ObjectId(),
            title: 'Test Event Submitted',
            status: 'open',
            save: sinon.stub().resolves(),
            organiser: organiser._id,
            closesAt: new Date(Date.now() + 1000000), // 1000 seconds in the future
        };

        const req = {
            user: organiser,
            params: { id: fakeEvent._id.toString() },
            body: { status: 'closed' },
        };

        const findEventStub = sinon.stub(Event, 'findById').resolves(fakeEvent);

        const publishStub = sinon
            .stub(EventBus.getInstance(), 'publish')
            .resolves();

        const res = mockRes();

        await updateEventStatus(req, res);

        expect(findEventStub.calledWith(req.params.id)).to.equal(true);
        expect(publishStub.called).to.equal(false);
        expect(res.status.called).to.equal(false);
        expect(findEventStub.calledOnce).to.equal(true);
        expect(fakeEvent.save.calledOnce).to.equal(true);
        expect(fakeEvent.status).to.equal('closed');
        expect(res.json.calledWith(fakeEvent)).to.equal(true);
    });

    it('does not save or publish when a draft is closed (400, FR-N1 AC3)', async () => {
        const organiser = makeUser(new mongoose.Types.ObjectId().toString());

        const fakeEvent = {
            _id: new mongoose.Types.ObjectId(),
            title: 'Test Event Submitted',
            status: 'draft',
            save: sinon.stub().resolves(),
            organiser: organiser._id,
            closesAt: new Date(Date.now() + 1000000), // 1000 seconds in the future
        };

        const req = {
            user: organiser,
            params: { id: fakeEvent._id.toString() },
            body: { status: 'closed' },
        };

        const findEventStub = sinon.stub(Event, 'findById').resolves(fakeEvent);

        const publishStub = sinon
            .stub(EventBus.getInstance(), 'publish')
            .resolves();

        const res = mockRes();

        await updateEventStatus(req, res);

        expect(findEventStub.calledWith(req.params.id)).to.equal(true);
        expect(publishStub.called).to.equal(false);
        expect(res.status.calledWith(400)).to.equal(true);
        expect(fakeEvent.save.called).to.equal(false);
        expect(fakeEvent.status).to.equal('draft');
        expect(
            res.json.calledWith({
                message: "Can't change status from draft to closed",
            }),
        ).to.equal(true);
    });

    it("does not save or publish when a draft that hasn't started is opened (400, FR-N1 AC3)", async () => {
        const organiser = makeUser(new mongoose.Types.ObjectId().toString());

        const fakeEvent = {
            _id: new mongoose.Types.ObjectId(),
            title: 'Test Event Submitted',
            status: 'draft',
            save: sinon.stub().resolves(),
            organiser: organiser._id,
            closesAt: new Date(Date.now() + 1000000), // 1000 seconds in the future
            startDate: new Date(Date.now() + 1000000), // 1000 seconds in the future
        };

        const req = {
            user: organiser,
            params: { id: fakeEvent._id.toString() },
            body: { status: 'open' },
        };

        const findEventStub = sinon.stub(Event, 'findById').resolves(fakeEvent);

        const publishStub = sinon
            .stub(EventBus.getInstance(), 'publish')
            .resolves();

        const res = mockRes();

        await updateEventStatus(req, res);

        expect(findEventStub.calledWith(req.params.id)).to.equal(true);
        expect(publishStub.called).to.equal(false);
        expect(res.status.calledWith(400)).to.equal(true);
        expect(fakeEvent.save.called).to.equal(false);
        expect(fakeEvent.status).to.equal('draft');
        expect(
            res.json.calledWith({
                message:
                    "This event hasn't started yet, so feedback cannot be opened",
            }),
        ).to.equal(true);
        expect(publishStub.called).to.equal(false);
    });

    it('still returns the opened event (200) and logs when publish rejects (NFR-N1)', async () => {
        const organiser = makeUser(new mongoose.Types.ObjectId().toString());
        const errorStub = sinon.stub(console, 'error');
        const fakeEvent = {
            _id: new mongoose.Types.ObjectId(),
            title: 'Test Event Submitted',
            status: 'draft',
            save: sinon.stub().resolves(),
            organiser: organiser._id,
            closesAt: new Date(Date.now() + 1000000), // 1000 seconds in the future
            startDate: new Date(Date.now() - 1000000), // 1000 seconds ago
        };

        const req = {
            user: organiser,
            params: { id: fakeEvent._id.toString() },
            body: { status: 'open' },
        };

        const findEventStub = sinon.stub(Event, 'findById').resolves(fakeEvent);

        const publishStub = sinon
            .stub(EventBus.getInstance(), 'publish')
            .rejects(new Error('Bus down'));

        const res = mockRes();

        await updateEventStatus(req, res);
        await new Promise((resolve) => setImmediate(resolve)); // wait for the publish to fail

        expect(findEventStub.calledWith(req.params.id)).to.equal(true);
        expect(publishStub.calledOnce).to.equal(true);
        expect(res.status.called).to.equal(false);
        expect(fakeEvent.save.calledOnce).to.equal(true);
        expect(fakeEvent.status).to.equal('open');
        expect(errorStub.calledOnce).to.equal(true);
        expect(errorStub.firstCall.args[0]).to.equal(
            '[EventBus] publish failed:',
        );
        expect(errorStub.firstCall.args[1]).to.equal('Bus down');
        expect(res.json.calledWith(fakeEvent)).to.equal(true);
    });
});

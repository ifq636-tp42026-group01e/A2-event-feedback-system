const { expect } = require('chai');
const sinon = require('sinon');
const mongoose = require('mongoose');
const Event = require('../models/Event');
const Feedback = require('../models/Feedback');
const { submitFeedback } = require('../controllers/feedbackController');
const EventBus = require('../events/EventBus');

const mockRes = () => {
    const res = {};
    res.status = sinon.stub().returns(res);
    res.json = sinon.stub().returns(res);

    return res;
};

// User document has both _id and id
const makeUser = (id) => ({ _id: new mongoose.Types.ObjectId(id), id });

describe('submitFeedback()', () => {
    afterEach(() => {
        sinon.restore();
    });

    it('publishes a feedback submitted event with the correct payload (FR-N2, NFR-N4)', async () => {
        const fakeEvent = {
            _id: new mongoose.Types.ObjectId(),
            title: 'Test Event Submitted',
            organiser: new mongoose.Types.ObjectId(),
            isFeedbackOpen: () => true,
        };

        const fakeFeedback = {
            _id: new mongoose.Types.ObjectId(),
            anonymous: true,
        };

        const findEventStub = sinon.stub(Event, 'findById').resolves(fakeEvent);

        const createFeedbackStub = sinon
            .stub(Feedback, 'create')
            .resolves(fakeFeedback);

        const findOneStub = sinon.stub(Feedback, 'findOne').resolves(null);

        const publishStub = sinon
            .stub(EventBus.getInstance(), 'publish')
            .resolves();

        const req = {
            user: makeUser(new mongoose.Types.ObjectId().toString()),
            body: {
                eventId: new mongoose.Types.ObjectId().toString(),
                rating: 4,
                metExpectations: 'Yes',
            },
        };

        const res = mockRes();

        await submitFeedback(req, res);

        expect(createFeedbackStub.calledOnce).to.equal(true);
        expect(publishStub.calledOnce).to.equal(true);
        expect(publishStub.firstCall.args[0]).to.equal('feedback.submitted');
        expect(publishStub.firstCall.args[1]).to.deep.equal({
            feedbackId: fakeFeedback._id.toString(),
            eventId: fakeEvent._id.toString(),
            organiserId: fakeEvent.organiser.toString(),
            anonymous: true,
            eventTitle: fakeEvent.title.toString(),
        });
        expect(res.status.calledWith(201)).to.equal(true);
        expect(res.json.calledWith(fakeFeedback)).to.equal(true);
        expect(findOneStub.calledOnce).to.equal(true);
    });

    it('still returns 201, with the feedback when publish rejects (NFR-N1)', async () => {
        const fakeEvent = {
            _id: new mongoose.Types.ObjectId(),
            title: 'Test Event Submitted',
            organiser: new mongoose.Types.ObjectId(),
            isFeedbackOpen: () => true,
        };

        const fakeFeedback = {
            _id: new mongoose.Types.ObjectId(),
            anonymous: true,
        };

        const findEventStub = sinon.stub(Event, 'findById').resolves(fakeEvent);

        const createFeedbackStub = sinon
            .stub(Feedback, 'create')
            .resolves(fakeFeedback);

        const findOneStub = sinon.stub(Feedback, 'findOne').resolves(null);

        const publishStub = sinon
            .stub(EventBus.getInstance(), 'publish')
            .rejects(new Error('Bus down'));

        const errorStub = sinon.stub(console, 'error');

        const req = {
            user: makeUser(new mongoose.Types.ObjectId().toString()),
            body: {
                eventId: new mongoose.Types.ObjectId().toString(),
                rating: 4,
                metExpectations: 'Yes',
            },
        };

        const res = mockRes();

        await submitFeedback(req, res);
        await new Promise((resolve) => setImmediate(resolve));
        errorStub.restore();

        expect(errorStub.calledOnce).to.equal(true);
        expect(createFeedbackStub.calledOnce).to.equal(true);
        expect(publishStub.calledOnce).to.equal(true);
        expect(errorStub.firstCall.args[0]).to.equal(
            '[EventBus] publish failed:',
        );
        expect(errorStub.firstCall.args[1]).to.equal('Bus down');
        expect(res.status.calledWith(201)).to.equal(true);
        expect(res.json.calledWith(fakeFeedback)).to.equal(true);
        expect(findOneStub.calledOnce).to.equal(true);
    });

    it('still returns 201, with the feedback when publish throws an error (NFR-N1)', async () => {
        const fakeEvent = {
            _id: new mongoose.Types.ObjectId(),
            title: 'Test Event Submitted',
            organiser: new mongoose.Types.ObjectId(),
            isFeedbackOpen: () => true,
        };

        const fakeFeedback = {
            _id: new mongoose.Types.ObjectId(),
            anonymous: true,
        };

        const findEventStub = sinon.stub(Event, 'findById').resolves(fakeEvent);

        const createFeedbackStub = sinon
            .stub(Feedback, 'create')
            .resolves(fakeFeedback);

        const findOneStub = sinon.stub(Feedback, 'findOne').resolves(null);

        const publishStub = sinon
            .stub(EventBus.getInstance(), 'publish')
            .throws(new Error('Bus down'));

        const errorStub = sinon.stub(console, 'error');

        const req = {
            user: makeUser(new mongoose.Types.ObjectId().toString()),
            body: {
                eventId: new mongoose.Types.ObjectId().toString(),
                rating: 4,
                metExpectations: 'Yes',
            },
        };

        const res = mockRes();

        await submitFeedback(req, res);
        await new Promise((resolve) => setImmediate(resolve));
        errorStub.restore();

        expect(errorStub.calledOnce).to.equal(true);
        expect(createFeedbackStub.calledOnce).to.equal(true);
        expect(publishStub.calledOnce).to.equal(true);
        expect(errorStub.firstCall.args[0]).to.equal(
            '[EventBus] Error publishing feedback submitted',
        );
        expect(errorStub.firstCall.args[1]).to.equal('Bus down');
        expect(res.status.calledWith(201)).to.equal(true);
        expect(res.json.calledWith(fakeFeedback)).to.equal(true);
        expect(findOneStub.calledOnce).to.equal(true);
    });
});

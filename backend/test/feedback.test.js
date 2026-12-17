const { expect } = require('chai');
const sinon = require('sinon');
const mongoose = require('mongoose');
const Event = require('../models/Event');
const Feedback = require('../models/Feedback');
const {
    submitFeedback,
    updateFeedback,
    deleteFeedback,
} = require('../controllers/feedbackController');

const makeRes = () => ({
    status: sinon.stub().returnsThis(),
    json: sinon.spy(),
});

// User document has both _id and id
const makeUser = (id) => ({ _id: new mongoose.Types.ObjectId(id), id });

describe('SubmitFeedback Function Test', () => {
    const req = {
        user: makeUser(new mongoose.Types.ObjectId().toString()),
        body: {
            eventId: new mongoose.Types.ObjectId().toString(),
            rating: 4,
            metExpectations: 'Yes',
        },
    };

    afterEach(() => {
        sinon.restore();
    });

    it('should create feedback and return 201', async () => {
        sinon.stub(Event, 'findById').resolves({
            _id: new mongoose.Types.ObjectId(),
            title: 'Test Event',
            organiser: new mongoose.Types.ObjectId(),
            isFeedbackOpen: () => true,
        });
        sinon.stub(Feedback, 'findOne').resolves(null);
        const createStub = sinon
            .stub(Feedback, 'create')
            .resolves({ _id: new mongoose.Types.ObjectId(), anonymous: false });
        const res = makeRes();

        await submitFeedback(req, res);

        expect(createStub.calledOnce).to.be.true;
        expect(res.status.calledWith(201)).to.be.true;
    });

    it('should return 400 if rating and expectations are missing', async () => {
        const res = makeRes();

        await submitFeedback(
            { ...req, body: { eventId: req.body.eventId } },
            res,
        );

        expect(res.status.calledWith(400)).to.be.true;
    });

    it('should return 403 if the event is closed', async () => {
        sinon.stub(Event, 'findById').resolves({ isFeedbackOpen: () => false });
        const createStub = sinon.stub(Feedback, 'create');
        const res = makeRes();

        await submitFeedback(req, res);

        expect(res.status.calledWith(403)).to.be.true;
        expect(createStub.called).to.be.false;
    });

    it('should return 409 if the attendee already left feedback', async () => {
        sinon.stub(Event, 'findById').resolves({ isFeedbackOpen: () => true });
        sinon.stub(Feedback, 'findOne').resolves({});
        const res = makeRes();

        await submitFeedback(req, res);

        expect(res.status.calledWith(409)).to.be.true;
    });
});

describe('UpdateFeedback and DeleteFeedback Function Test', () => {
    const ownerId = new mongoose.Types.ObjectId().toString();
    const otherId = new mongoose.Types.ObjectId().toString();
    const body = { rating: 5, metExpectations: 'Yes' };

    // Feedback.findById(id).populate('event') stub
    const stubFeedback = (open) => {
        const feedback = {
            user: new mongoose.Types.ObjectId(ownerId),
            event: { isFeedbackOpen: () => open },
            save: sinon.stub().resolves(),
            deleteOne: sinon.stub().resolves(),
        };
        sinon.stub(Feedback, 'findById').returns({
            populate: sinon.stub().resolves(feedback),
        });
        return feedback;
    };

    const makeReq = (userId) => ({
        params: { id: new mongoose.Types.ObjectId().toString() },
        user: makeUser(userId),
        body,
    });

    afterEach(() => {
        sinon.restore();
    });

    it('should update feedback for the owner', async () => {
        const feedback = stubFeedback(true);
        const res = makeRes();

        await updateFeedback(makeReq(ownerId), res);

        expect(feedback.save.calledOnce).to.be.true;
        expect(feedback.rating).to.equal(5);
    });

    it("should return 403 when updating someone else's feedback", async () => {
        const feedback = stubFeedback(true);
        const res = makeRes();

        await updateFeedback(makeReq(otherId), res);

        expect(res.status.calledWith(403)).to.be.true;
        expect(feedback.save.called).to.be.false;
    });

    it('should return 403 when updating after feedback has closed', async () => {
        const feedback = stubFeedback(false);
        const res = makeRes();

        await updateFeedback(makeReq(ownerId), res);

        expect(res.status.calledWith(403)).to.be.true;
        expect(feedback.save.called).to.be.false;
    });

    it('should delete feedback for the owner', async () => {
        const feedback = stubFeedback(true);
        const res = makeRes();

        await deleteFeedback(makeReq(ownerId), res);

        expect(feedback.deleteOne.calledOnce).to.be.true;
    });

    it("should return 403 when deleting someone else's feedback", async () => {
        const feedback = stubFeedback(true);
        const res = makeRes();

        await deleteFeedback(makeReq(otherId), res);

        expect(res.status.calledWith(403)).to.be.true;
        expect(feedback.deleteOne.called).to.be.false;
    });

    it('should return 403 when deleting after feedback has closed', async () => {
        const feedback = stubFeedback(false);
        const res = makeRes();

        await deleteFeedback(makeReq(ownerId), res);

        expect(res.status.calledWith(403)).to.be.true;
        expect(feedback.deleteOne.called).to.be.false;
    });

    it('should return 404 when deleting feedback that does not exist', async () => {
        sinon.stub(Feedback, 'findById').returns({
            populate: sinon.stub().resolves(null),
        });
        const res = makeRes();

        await deleteFeedback(makeReq(ownerId), res);

        expect(res.status.calledWith(404)).to.be.true;
    });
});

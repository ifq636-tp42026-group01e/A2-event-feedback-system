const { expect } = require('chai');
const sinon = require('sinon');
const mongoose = require('mongoose');
const OrganiserRequest = require('../models/OrganiserRequest');
const User = require('../models/User');
const { createRoleUser } = require('../roles/userFactory');
const {
    createOrganiserRequest,
    getMyOrganiserRequest,
    getOrganiserRequests,
    decideOrganiserRequest,
} = require('../controllers/organiserRequestController');
const EventBus = require('../events/EventBus');
const EVENT_NAMES = require('../events/eventNames');

const makeRes = () => ({
    status: sinon.stub().returnsThis(),
    json: sinon.spy(),
});

const makeReq = (role, body) => {
    const user = { _id: new mongoose.Types.ObjectId(), role };
    return { user, roleUser: createRoleUser(user), body };
};

describe('CreateOrganiserRequest Function Test', () => {
    afterEach(() => {
        sinon.restore();
    });

    it('should create a pending request and return 201', async () => {
        const findOneStub = sinon
            .stub(OrganiserRequest, 'findOne')
            .resolves(null);
        const createStub = sinon
            .stub(OrganiserRequest, 'create')
            .resolves({ status: 'pending' });
        const req = makeReq('attendee', {
            reason: '  Running the study group ',
        });
        const res = makeRes();

        await createOrganiserRequest(req, res);

        expect(res.status.calledWith(201)).to.be.true;
        // only a pending req should block a new one
        expect(
            findOneStub.calledWith({ user: req.user._id, status: 'pending' }),
        ).to.be.true;
        // reason is saved trimmed
        expect(createStub.firstCall.args[0].reason).to.equal(
            'Running the study group',
        );
    });

    it('should return 409 if a request is already pending', async () => {
        sinon.stub(OrganiserRequest, 'findOne').resolves({ status: 'pending' });
        const createStub = sinon.stub(OrganiserRequest, 'create');
        const res = makeRes();

        await createOrganiserRequest(
            makeReq('attendee', { reason: 'Again' }),
            res,
        );

        expect(res.status.calledWith(409)).to.be.true;
        expect(createStub.called).to.be.false;
    });

    it('should return 409 if the unique index catches a double submit', async () => {
        sinon.stub(OrganiserRequest, 'findOne').resolves(null);
        sinon.stub(OrganiserRequest, 'create').rejects({ code: 11000 });
        const res = makeRes();

        await createOrganiserRequest(
            makeReq('attendee', { reason: 'Hi' }),
            res,
        );

        expect(res.status.calledWith(409)).to.be.true;
    });

    it('should return 400 if the reason is empty', async () => {
        const findStub = sinon.stub(OrganiserRequest, 'findOne');
        const res = makeRes();

        await createOrganiserRequest(
            makeReq('attendee', { reason: '   ' }),
            res,
        );

        expect(res.status.calledWith(400)).to.be.true;
        expect(findStub.called).to.be.false;
    });

    it('should return 400 if the reason is over 255 characters', async () => {
        const res = makeRes();

        await createOrganiserRequest(
            makeReq('attendee', { reason: 'a'.repeat(256) }),
            res,
        );

        expect(res.status.calledWith(400)).to.be.true;
    });

    it('should accept a reason of exactly 255 characters', async () => {
        sinon.stub(OrganiserRequest, 'findOne').resolves(null);
        sinon.stub(OrganiserRequest, 'create').resolves({ status: 'pending' });
        const res = makeRes();

        await createOrganiserRequest(
            makeReq('attendee', { reason: 'a'.repeat(255) }),
            res,
        );

        expect(res.status.calledWith(201)).to.be.true;
    });

    it('should return 400 if the reason is not a string', async () => {
        const res = makeRes();

        await createOrganiserRequest(
            makeReq('attendee', { reason: { $ne: '' } }),
            res,
        );

        expect(res.status.calledWith(400)).to.be.true;
    });

    it('should return 403 for organisers and admins', async () => {
        const createStub = sinon.stub(OrganiserRequest, 'create');

        for (const role of ['organiser', 'admin']) {
            const res = makeRes();
            await createOrganiserRequest(makeReq(role, { reason: 'Hi' }), res);
            expect(res.status.calledWith(403)).to.be.true;
        }
        expect(createStub.called).to.be.false;
    });
});

describe('GetMyOrganiserRequest Function Test', () => {
    afterEach(() => {
        sinon.restore();
    });

    it('should return the latest request', async () => {
        const latest = { status: 'rejected' };
        const sortStub = sinon.stub().resolves(latest);
        sinon.stub(OrganiserRequest, 'findOne').returns({ sort: sortStub });
        const res = makeRes();

        await getMyOrganiserRequest(makeReq('attendee'), res);

        expect(sortStub.calledWith({ createdAt: -1 })).to.be.true;
        expect(res.json.calledWith(latest)).to.be.true;
    });

    it('should return null if the user has never asked', async () => {
        sinon
            .stub(OrganiserRequest, 'findOne')
            .returns({ sort: sinon.stub().resolves(null) });
        const res = makeRes();

        await getMyOrganiserRequest(makeReq('attendee'), res);

        expect(res.json.calledWith(null)).to.be.true;
    });
});

describe('GetOrganiserRequests Function Test', () => {
    afterEach(() => {
        sinon.restore();
    });

    // OrganiserRequest.find(filter).populate().sort() stub
    const stubFind = (result) => {
        const sortStub = sinon.stub().resolves(result);
        const populateStub = sinon.stub().returns({ sort: sortStub });
        const findStub = sinon
            .stub(OrganiserRequest, 'find')
            .returns({ populate: populateStub });
        return { findStub, populateStub, sortStub };
    };

    it('should return pending requests oldest first with name and email', async () => {
        const requests = [{ status: 'pending' }, { status: 'pending' }];
        const { findStub, populateStub, sortStub } = stubFind(requests);
        const req = makeReq('admin');
        req.query = { status: 'pending' };
        const res = makeRes();

        await getOrganiserRequests(req, res);

        expect(findStub.calledWith({ status: 'pending' })).to.be.true;
        expect(populateStub.calledWith('user', 'name email')).to.be.true;
        expect(sortStub.calledWith({ createdAt: 1 })).to.be.true;
        expect(res.json.calledWith(requests)).to.be.true;
    });

    it('should return 403 for attendees and organisers', async () => {
        const findStub = sinon.stub(OrganiserRequest, 'find');

        for (const role of ['attendee', 'organiser']) {
            const req = makeReq(role);
            req.query = {};
            const res = makeRes();
            await getOrganiserRequests(req, res);
            expect(res.status.calledWith(403)).to.be.true;
        }
        expect(findStub.called).to.be.false;
    });
});

describe('DecideOrganiserRequest Function Test', () => {
    afterEach(() => {
        sinon.restore();
    });

    const makeDecideReq = (role, decision) => {
        const req = makeReq(role, { decision });
        req.params = { id: new mongoose.Types.ObjectId().toString() };
        return req;
    };

    it('should approve a pending request and make the user an organiser', async () => {
        const requesterId = new mongoose.Types.ObjectId();
        const updated = {
            _id: new mongoose.Types.ObjectId(),
            user: requesterId,
            status: 'approved',
        };
        const updateStub = sinon
            .stub(OrganiserRequest, 'findOneAndUpdate')
            .resolves(updated);
        const userStub = sinon.stub(User, 'findByIdAndUpdate').resolves({});
        const req = makeDecideReq('admin', 'approved');
        const res = makeRes();

        await decideOrganiserRequest(req, res);

        // only matches pending requests
        expect(updateStub.firstCall.args[0]).to.deep.equal({
            _id: req.params.id,
            status: 'pending',
        });
        expect(updateStub.firstCall.args[1].decidedBy).to.equal(req.user._id);
        expect(userStub.calledWith(requesterId, { role: 'organiser' })).to.be
            .true;
        expect(res.json.calledWith(updated)).to.be.true;
    });

    it('should reject a pending request and leave the user as an attendee', async () => {
        const updated = {
            _id: new mongoose.Types.ObjectId(),
            user: new mongoose.Types.ObjectId(),
            status: 'rejected',
        };
        sinon.stub(OrganiserRequest, 'findOneAndUpdate').resolves(updated);
        const userStub = sinon.stub(User, 'findByIdAndUpdate');
        const res = makeRes();

        await decideOrganiserRequest(makeDecideReq('admin', 'rejected'), res);

        expect(userStub.called).to.be.false;
        expect(res.json.calledWith(updated)).to.be.true;
    });

    it('should return 409 if the request was already decided', async () => {
        sinon.stub(OrganiserRequest, 'findOneAndUpdate').resolves(null);
        sinon
            .stub(OrganiserRequest, 'findById')
            .resolves({ status: 'approved' });
        const userStub = sinon.stub(User, 'findByIdAndUpdate');
        const res = makeRes();

        await decideOrganiserRequest(makeDecideReq('admin', 'rejected'), res);

        expect(res.status.calledWith(409)).to.be.true;
        expect(userStub.called).to.be.false;
    });

    it('should return 400 for a decision that is not approved or rejected', async () => {
        const updateStub = sinon.stub(OrganiserRequest, 'findOneAndUpdate');

        for (const decision of ['maybe', { $ne: '' }]) {
            const res = makeRes();
            await decideOrganiserRequest(makeDecideReq('admin', decision), res);
            expect(res.status.calledWith(400)).to.be.true;
        }
        expect(updateStub.called).to.be.false;
    });

    it('should return 403 for attendees and organisers', async () => {
        const updateStub = sinon.stub(OrganiserRequest, 'findOneAndUpdate');

        for (const role of ['attendee', 'organiser']) {
            const res = makeRes();
            await decideOrganiserRequest(makeDecideReq(role, 'approved'), res);
            expect(res.status.calledWith(403)).to.be.true;
        }
        expect(updateStub.called).to.be.false;
    });

    it('should put the request back to pending if the role update fails', async () => {
        const updated = {
            _id: new mongoose.Types.ObjectId(),
            user: new mongoose.Types.ObjectId(),
            status: 'approved',
        };
        sinon.stub(OrganiserRequest, 'findOneAndUpdate').resolves(updated);
        sinon.stub(User, 'findByIdAndUpdate').rejects(new Error('db down'));
        const revertStub = sinon
            .stub(OrganiserRequest, 'findByIdAndUpdate')
            .resolves();
        const res = makeRes();

        await decideOrganiserRequest(makeDecideReq('admin', 'approved'), res);

        expect(revertStub.firstCall.args[1].status).to.equal('pending');
        expect(res.status.calledWith(500)).to.be.true;
    });

    it('should save a reason, trimmed when request is rejected (FR-N6 AC3)', async () => {
        const updated = {
            _id: new mongoose.Types.ObjectId(),
            user: new mongoose.Types.ObjectId(),
            status: 'rejected',
        };

        const updateStub = sinon
            .stub(OrganiserRequest, 'findOneAndUpdate')
            .resolves(updated);

        const res = makeRes();
        const req = makeDecideReq('admin', 'rejected');
        req.body.decisionReason = ' Not enough detail ';
        await decideOrganiserRequest(req, res);

        expect(res.json.calledWith(updated)).to.be.true;
        expect(updateStub.firstCall.args[1].status).to.equal('rejected');
        expect(updateStub.firstCall.args[1].decisionReason).to.equal(
            'Not enough detail',
        );
        expect(updateStub.firstCall.args[0]._id).to.equal(req.params.id);
    });

    it('should ignore the reason when the request is approved (FR-N6 AC3)', async () => {
        const updated = {
            _id: new mongoose.Types.ObjectId(),
            user: new mongoose.Types.ObjectId(),
            status: 'approved',
        };

        const updateStub = sinon
            .stub(OrganiserRequest, 'findOneAndUpdate')
            .resolves(updated);
        const userStub = sinon.stub(User, 'findByIdAndUpdate').resolves({});

        const res = makeRes();
        const req = makeDecideReq('admin', 'approved');
        req.body.decisionReason = 'Welcome aboard';
        await decideOrganiserRequest(req, res);

        expect(res.json.calledWith(updated)).to.be.true;
        expect(userStub.calledOnce).to.equal(true);
        expect(updateStub.firstCall.args[1].status).to.equal('approved');
        expect(updateStub.firstCall.args[1].decisionReason).to.be.undefined;
        expect(updateStub.firstCall.args[0]._id).to.equal(req.params.id);
    });

    it('should return 400 if the reason is over 255 characters (FR-N6 AC3)', async () => {
        const updateStub = sinon.stub(OrganiserRequest, 'findOneAndUpdate');

        const userStub = sinon.stub(User, 'findByIdAndUpdate').resolves({});

        const req = makeDecideReq('admin', 'rejected');
        const res = makeRes();
        req.body.decisionReason = 'a'.repeat(256);
        await decideOrganiserRequest(req, res);

        expect(updateStub.called).to.equal(false);
        expect(userStub.calledOnce).to.equal(false);
        expect(res.status.calledWith(400)).to.equal(true);
        expect(res.json.firstCall.args[0].errors.decisionReason).to.equal(
            'Must be 255 characters or less',
        );
    });

    it('should ignore a reason that is not a string (FR-N6 AC3)', async () => {
        const updated = {
            _id: new mongoose.Types.ObjectId(),
            user: new mongoose.Types.ObjectId(),
            status: 'rejected',
        };

        const updateStub = sinon
            .stub(OrganiserRequest, 'findOneAndUpdate')
            .resolves(updated);

        const res = makeRes();
        const req = makeDecideReq('admin', 'rejected');
        req.body.decisionReason = { $ne: '' };
        await decideOrganiserRequest(req, res);

        expect(res.json.calledWith(updated)).to.be.true;
        expect(updateStub.firstCall.args[1].status).to.equal('rejected');
        expect(updateStub.firstCall.args[1]).to.not.have.property(
            'decisionReason',
        );
        expect(updateStub.firstCall.args[0]._id).to.equal(req.params.id);
    });

    it('publishes organiser.request.decided without a reason when approved (FR-N6 AC1)', async () => {
        const updated = {
            _id: new mongoose.Types.ObjectId(),
            user: new mongoose.Types.ObjectId(),
            status: 'approved',
        };

        const updateStub = sinon
            .stub(OrganiserRequest, 'findOneAndUpdate')
            .resolves(updated);

        const userStub = sinon.stub(User, 'findByIdAndUpdate').resolves({});

        const res = makeRes();
        const req = makeDecideReq('admin', 'approved');
        req.body.decisionReason = 'Welcome aboard';

        const publishStub = sinon
            .stub(EventBus.getInstance(), 'publish')
            .resolves();

        await decideOrganiserRequest(req, res);

        expect(userStub.calledOnce).to.equal(true);
        expect(publishStub.calledOnce).to.equal(true);
        expect(
            publishStub.calledOnceWith(EVENT_NAMES.ORGANISER_REQUEST_DECIDED),
        ).to.equal(true);
        expect(updateStub.firstCall.args[0]._id).to.equal(req.params.id);
        expect(updateStub.firstCall.args[1].status).to.equal('approved');

        expect(res.json.calledWith(updated)).to.equal(true);
        expect(publishStub.firstCall.args[1]).to.deep.equal({
            requestId: updated._id.toString(),
            recipientId: updated.user.toString(),
            decision: 'approved',
            decisionReason: undefined,
        });
    });

    it('reject request for organiser with a reason (FR-N6 AC2, AC3)', async () => {
        const updated = {
            _id: new mongoose.Types.ObjectId(),
            user: new mongoose.Types.ObjectId(),
            status: 'rejected',
            decisionReason: 'Not enough detail',
        };

        const updateStub = sinon
            .stub(OrganiserRequest, 'findOneAndUpdate')
            .resolves(updated);

        const userStub = sinon.stub(User, 'findByIdAndUpdate').resolves({});

        const res = makeRes();
        const req = makeDecideReq('admin', 'rejected');
        req.body.decisionReason = 'Not enough detail';

        const publishStub = sinon
            .stub(EventBus.getInstance(), 'publish')
            .resolves();

        await decideOrganiserRequest(req, res);

        expect(userStub.called).to.equal(false);
        expect(publishStub.calledOnce).to.equal(true);
        expect(
            publishStub.calledOnceWith(EVENT_NAMES.ORGANISER_REQUEST_DECIDED),
        ).to.equal(true);
        expect(updateStub.firstCall.args[0]._id).to.equal(req.params.id);
        expect(updateStub.firstCall.args[1].status).to.equal('rejected');

        expect(res.json.calledWith(updated)).to.equal(true);
        expect(publishStub.firstCall.args[1]).to.deep.equal({
            requestId: updated._id.toString(),
            recipientId: updated.user.toString(),
            decision: 'rejected',
            decisionReason: 'Not enough detail',
        });
        expect(updateStub.firstCall.args[1].decisionReason).to.equal(
            'Not enough detail',
        );
    });

    it('should return 409, and does not publish or change the role when the request was already decided', async () => {
        const existing = {
            _id: new mongoose.Types.ObjectId(),
            user: new mongoose.Types.ObjectId(),
            status: 'approved',
        };

        const updateStub = sinon
            .stub(OrganiserRequest, 'findOneAndUpdate')
            .resolves(null);

        const findStub = sinon
            .stub(OrganiserRequest, 'findById')
            .resolves(existing);

        const userStub = sinon.stub(User, 'findByIdAndUpdate');
        const publishStub = sinon.stub(EventBus.getInstance(), 'publish');

        const res = makeRes();
        const req = makeDecideReq('admin', 'rejected');
        req.body.decisionReason = 'Not enough detail';

        await decideOrganiserRequest(req, res);

        expect(res.status.calledWith(409)).to.be.true;
        expect(res.json.firstCall.args[0].message).to.equal(
            'This request has already been approved',
        );
        expect(updateStub.firstCall.args[0].status).to.equal('pending');
        expect(findStub.calledOnceWith(req.params.id)).to.equal(true);
        expect(publishStub.called).to.equal(false);
        expect(userStub.called).to.equal(false);
    });

    it('rolls back to pending, responds 500 with error and does not publish when the role update fails (FR-N6)', async () => {
        const updated = {
            _id: new mongoose.Types.ObjectId(),
            user: new mongoose.Types.ObjectId(),
            status: 'approved',
        };

        const updateStub = sinon
            .stub(OrganiserRequest, 'findOneAndUpdate')
            .resolves(updated);

        const publishStub = sinon
            .stub(EventBus.getInstance(), 'publish')
            .resolves();

        const userStub = sinon
            .stub(User, 'findByIdAndUpdate')
            .rejects(new Error('db down'));

        const revertStub = sinon
            .stub(OrganiserRequest, 'findByIdAndUpdate')
            .resolves(updated);

        const res = makeRes();

        await decideOrganiserRequest(makeDecideReq('admin', 'approved'), res);

        expect(publishStub.called).to.equal(false);
        expect(updateStub.firstCall.args[0].status).to.equal('pending');
        expect(updateStub.firstCall.args[1].status).to.equal('approved');
        expect(revertStub.firstCall.args[1].status).to.equal('pending');
        expect(revertStub.firstCall.args[1].$unset).to.have.all.keys(
            'decidedBy',
            'decidedAt',
        );
        expect(res.json.firstCall.args[0].message).to.equal('db down');
        expect(revertStub.calledOnce).to.equal(true);
        expect(userStub.calledOnce).to.equal(true);
        expect(res.status.calledWith(500)).to.be.true;
    });

    it('still responds with the decided request and logs when publish rejects (FR-N6, NFR-N1)', async () => {
        const updated = {
            _id: new mongoose.Types.ObjectId(),
            user: new mongoose.Types.ObjectId(),
            status: 'rejected',
            decisionReason: 'Not enough detail',
        };

        const updateStub = sinon
            .stub(OrganiserRequest, 'findOneAndUpdate')
            .resolves(updated);

        const userStub = sinon.stub(User, 'findByIdAndUpdate').resolves({});

        const errorStub = sinon.stub(console, 'error');

        const res = makeRes();
        const req = makeDecideReq('admin', 'rejected');
        req.body.decisionReason = 'Not enough detail';

        const publishStub = sinon
            .stub(EventBus.getInstance(), 'publish')
            .rejects(new Error('bus down'));

        await decideOrganiserRequest(req, res);

        expect(userStub.called).to.equal(false);
        expect(publishStub.calledOnce).to.equal(true);
        expect(res.json.calledWith(updated)).to.equal(true);
        expect(
            publishStub.calledOnceWith(EVENT_NAMES.ORGANISER_REQUEST_DECIDED),
        ).to.equal(true);
        expect(updateStub.firstCall.args[0]._id).to.equal(req.params.id);
        expect(updateStub.firstCall.args[1].status).to.equal('rejected');

        await new Promise((resolve) => setImmediate(resolve));

        expect(errorStub.calledOnce).to.equal(true);
        expect(errorStub.firstCall.args[1]).to.equal('bus down');
    });
});

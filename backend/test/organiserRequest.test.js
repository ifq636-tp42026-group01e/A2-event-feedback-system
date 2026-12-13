const { expect } = require('chai');
const sinon = require('sinon');
const mongoose = require('mongoose');
const OrganiserRequest = require('../models/OrganiserRequest');
const { createRoleUser } = require('../roles/userFactory');
const {
    createOrganiserRequest,
    getMyOrganiserRequest,
} = require('../controllers/organiserRequestController');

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

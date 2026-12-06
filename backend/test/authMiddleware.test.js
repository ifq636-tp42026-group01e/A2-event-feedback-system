const { expect } = require('chai');
const sinon = require('sinon');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');
const Attendee = require('../roles/Attendee');

describe('Protect Middleware Test', () => {
    let res;
    let next;

    beforeEach(() => {
        process.env.JWT_SECRET = 'test-secret';
        res = { status: sinon.stub().returnsThis(), json: sinon.spy() };
        next = sinon.spy();
    });

    afterEach(() => {
        sinon.restore();
    });

    // IFQ636A2-56 bug test
    // used to send a second 401 and crash the server
    it('should send only one 401 for an empty Bearer token', async () => {
        await protect({ headers: { authorization: 'Bearer ' } }, res, next);

        expect(res.status.calledOnceWith(401)).to.be.true;
        expect(next.called).to.be.false;
    });

    it('should return 401 for an invalid token', async () => {
        await protect({ headers: { authorization: 'Bearer abc' } }, res, next);

        expect(res.status.calledOnceWith(401)).to.be.true;
        expect(next.called).to.be.false;
    });

    // user needs a role, or protect sends 403
    it('should call next and set roleUser for a valid token', async () => {
        sinon.stub(User, 'findById').returns({
            select: sinon.stub().resolves({ _id: 'abc123', role: 'attendee' }),
        });
        const token = jwt.sign({ id: 'abc123' }, process.env.JWT_SECRET);
        const req = { headers: { authorization: `Bearer ${token}` } };

        await protect(req, res, next);

        expect(next.calledOnce).to.be.true;
        expect(res.status.called).to.be.false;
        expect(req.roleUser).to.be.instanceOf(Attendee);
    });

    it('should return 403 for a user with an unknown role', async () => {
        sinon.stub(User, 'findById').returns({
            select: sinon.stub().resolves({ _id: 'abc123', role: 'superuser' }),
        });
        const token = jwt.sign({ id: 'abc123' }, process.env.JWT_SECRET);

        await protect(
            { headers: { authorization: `Bearer ${token}` } },
            res,
            next,
        );

        expect(res.status.calledOnceWith(403)).to.be.true;
        expect(next.called).to.be.false;
    });
});

const { expect } = require('chai');
const sinon = require('sinon');
const User = require('../models/User');
const { registerUser, loginUser } = require('../controllers/authController');

const makeRes = () => ({
    status: sinon.stub().returnsThis(),
    json: sinon.spy(),
});

describe('LoginUser Function Test', () => {
    afterEach(() => {
        sinon.restore();
    });

    it('should return 400 and not query when email is an object', async () => {
        const findStub = sinon.stub(User, 'findOne');
        const res = makeRes();

        await loginUser(
            { body: { email: { $ne: null }, password: { $ne: null } } },
            res,
        );

        expect(res.status.calledOnceWith(400)).to.be.true;
        expect(findStub.called).to.be.false;
    });

    it('should return 400 and not query when password is an object', async () => {
        const findStub = sinon.stub(User, 'findOne');
        const res = makeRes();

        await loginUser(
            { body: { email: 'test@example.com', password: { $ne: null } } },
            res,
        );

        expect(res.status.calledOnceWith(400)).to.be.true;
        expect(findStub.called).to.be.false;
    });

    it('should return 401 for an unknown email', async () => {
        const findStub = sinon.stub(User, 'findOne').resolves(null);
        const res = makeRes();

        await loginUser(
            { body: { email: 'test@example.com', password: 'password123' } },
            res,
        );

        expect(findStub.calledOnce).to.be.true;
        expect(res.status.calledWith(401)).to.be.true;
    });
});

describe('RegisterUser Function Test', () => {
    const body = {
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
    };

    afterEach(() => {
        sinon.restore();
    });

    it('should return 400 and not query when email is an object', async () => {
        const findStub = sinon.stub(User, 'findOne');
        const res = makeRes();

        await registerUser({ body: { ...body, email: { $ne: null } } }, res);

        expect(res.status.calledOnceWith(400)).to.be.true;
        expect(res.json.firstCall.args[0].errors).to.have.key('email');
        expect(findStub.called).to.be.false;
    });

    it('should return 400 for an email over 254 characters', async () => {
        const findStub = sinon.stub(User, 'findOne');
        const res = makeRes();
        const longEmail = 'a'.repeat(250) + '@example.com';

        await registerUser({ body: { ...body, email: longEmail } }, res);

        expect(res.status.calledOnceWith(400)).to.be.true;
        expect(res.json.firstCall.args[0].errors).to.have.key('email');
        expect(findStub.called).to.be.false;
    });

    it('should run the query for a normal register', async () => {
        // an existing user, so it stops at the duplicate check
        const findStub = sinon.stub(User, 'findOne').resolves({});
        const res = makeRes();

        await registerUser({ body }, res);

        expect(findStub.calledOnce).to.be.true;
        expect(res.status.calledWith(400)).to.be.true;
    });
});

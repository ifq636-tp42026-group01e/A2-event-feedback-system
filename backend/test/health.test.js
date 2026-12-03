const { expect } = require('chai');
const sinon = require('sinon');
const mongoose = require('mongoose');
const { getHealth } = require('../controllers/healthController');

describe('Health Check Function Test', () => {
    let res;

    // sinon can't stub readState
    // so stub the _readyState value it reads from instead
    const stubReadyState = (state) => {
        sinon.stub(mongoose.connection, '_readyState').value(state);
    };

    beforeEach(() => {
        res = { status: sinon.stub().returnsThis(), json: sinon.spy() };
    });

    afterEach(() => {
        sinon.restore();
    });

    it('should return 200 when the database is connected', () => {
        stubReadyState(1);

        getHealth({}, res);

        expect(res.status.calledOnceWith(200)).to.be.true;
        const body = res.json.firstCall.args[0];
        expect(body.status).to.equal('ok');
        expect(body.db).to.equal('connected');
        expect(body.instance).to.be.a('string');
    });

    it('should return 503 when the database is disconnected', () => {
        stubReadyState(0);

        getHealth({}, res);

        expect(res.status.calledOnceWith(503)).to.be.true;
        expect(res.json.firstCall.args[0].db).to.equal('disconnected');
    });
});

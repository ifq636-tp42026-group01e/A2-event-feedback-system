const { expect } = require('chai');
const sinon = require('sinon');
const mongoose = require('mongoose');
const connectDB = require('../config/db');

describe('Database Connection Test', () => {
    let clock;

    beforeEach(() => {
        // fake timers so the 5 second retry can be skipped,
        // and stub exit/console so a failed connect doesn't stop mocha or fill the output
        clock = sinon.useFakeTimers();
        sinon.stub(console, 'error');
        sinon.stub(console, 'log');
        sinon.stub(process, 'exit');
    });

    afterEach(() => {
        clock.restore();
        sinon.restore();
    });

    it('should keep the server running and retry when the first connect fails', async () => {
        const connect = sinon
            .stub(mongoose, 'connect')
            .rejects(new Error('connection refused'));

        await connectDB(true);

        expect(process.exit.called).to.be.false;
        expect(connect.calledOnce).to.be.true;

        // after 5 seconds it tries again
        await clock.tickAsync(5000);
        expect(connect.calledTwice).to.be.true;
    });

    it('should exit when retry is off (seed and drop scripts)', async () => {
        sinon
            .stub(mongoose, 'connect')
            .rejects(new Error('connection refused'));

        await connectDB();

        expect(process.exit.calledOnceWith(1)).to.be.true;
    });
});

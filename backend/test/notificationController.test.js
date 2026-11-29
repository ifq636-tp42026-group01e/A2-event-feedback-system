const { expect } = require('chai');
const sinon = require('sinon');
const Notification = require('../models/Notification');
const {
    getMyNotifications,
    getUnreadCount,
    markAsRead
} = require('../controllers/notificationController');
const { afterEach } = require('mocha');
const mongoose = require('mongoose');
const NOTIFICATION_TYPES = require('../notifications/notificationTypes');

const mockRes = () => {
    const res = {};
    res.status = sinon.stub().returns(res);
    res.json = sinon.stub().returns(res);
    return res;
};

const mockQuery = result => ({
    sort: sinon.stub().returnsThis(),
    limit: sinon.stub().returnsThis(),
    populate: sinon.stub().returnsThis(),
    lean: sinon.stub().returns(result)
});

describe('notificationController (FR-N4, IFQ636A2-3)', () => {
    const userId = mongoose.Types.ObjectId();
    let req;
    let res;

    beforeEach(() => {
        req = { user: { _id: userId }, params: {} };
        res = mockRes();
    });

    afterEach(() => sinon.restore());

    describe('markAsRead()', () => {
        it('returns a 404 for an invalid id without querying the database', async () => {
            req.params.notificationId = 'not-an-id';
            const findStub = sinon.stub(Notification, 'findById');

            await markAsRead(req, res);

            expect(res.status.calledWith(404)).to.equal(true);
            expect(
                res.json.calledWith({ message: 'Notification not found' })
            ).to.equal(true);
            expect(findStub.called).to.equal(false);
        });

        it('returns a 404 for a valid notification id not found in DB', async () => {
            req.params.notificationId = '000000000000';
            const findStub = sinon.stub(Notification, 'findById');

            await markAsRead(req, res);

            expect(res.status.calledWith(404)).to.equal(true);
            expect(
                res.json.calledWith({ message: 'Notification not found' })
            ).to.equal(true);
            expect(findStub.calledOnce).to.equal(true);
        });

        it("returns a 403, for another user's notification and does not save it", async () => {
            req.params.notificationId =
                new mongoose.Types.ObjectId().toString();
            const fakeDocument = {
                recipient: mongoose.Types.ObjectId(),
                event: req.params.notificationId,
                read: false,
                save: sinon.stub().resolves()
            };
            const findStub = sinon
                .stub(Notification, 'findById')
                .resolves(fakeDocument);

            await markAsRead(req, res);

            expect(res.status.calledWith(403)).to.equal(true);
            expect(
                res.json.calledWith({
                    message: 'You can only update your own notifications'
                })
            ).to.equal(true);
            expect(findStub.calledOnce).to.equal(true);
            expect(fakeDocument.save.called).to.equal(false);
            expect(fakeDocument.read).to.equal(false);
        });

        it('marks users own unread notification as read and saves it', async () => {
            req.params.notificationId =
                new mongoose.Types.ObjectId().toString();
            const fakeDocument = {
                recipient: req.user._id,
                read: false,
                save: sinon.stub().resolves()
            };
            const findStub = sinon
                .stub(Notification, 'findById')
                .resolves(fakeDocument);

            await markAsRead(req, res);

            expect(res.status.calledWith(200)).to.equal(true);
            expect(findStub.calledOnce).to.equal(true);
            expect(fakeDocument.save.calledOnce).to.equal(true);
            expect(fakeDocument.read).to.equal(true);
            expect(res.json.calledWith(fakeDocument)).to.equal(true);
        });

        it('returns 200 for already read notification without saving it', async () => {
            req.params.notificationId =
                new mongoose.Types.ObjectId().toString();
            const fakeDocument = {
                recipient: req.user._id,
                read: true,
                save: sinon.stub().resolves()
            };
            const findStub = sinon
                .stub(Notification, 'findById')
                .resolves(fakeDocument);

            await markAsRead(req, res);

            expect(res.status.calledWith(200)).to.equal(true);
            expect(findStub.calledOnce).to.equal(true);
            expect(fakeDocument.save.called).to.equal(false);
            expect(fakeDocument.read).to.equal(true);
            expect(res.json.calledWith(fakeDocument)).to.equal(true);
        });

        it('returns 500 when database fails', async () => {
            req.params.notificationId =
                new mongoose.Types.ObjectId().toString();
            const findStub = sinon
                .stub(Notification, 'findById')
                .rejects(new Error('Database failed'));

            await markAsRead(req, res);

            expect(res.status.calledWith(500)).to.equal(true);
            expect(res.json.calledWith({message: 'Database failed'})).to.equal(true);
            expect(findStub.calledOnce).to.equal(true);
        });
    });
});

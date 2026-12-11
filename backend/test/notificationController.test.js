const { expect } = require('chai');
const sinon = require('sinon');
const Notification = require('../models/Notification');
const {
    getMyNotifications,
    getUnreadCount,
    markAsRead,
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

const mockQuery = (result) => ({
    sort: sinon.stub().returnsThis(),
    limit: sinon.stub().returnsThis(),
    populate: sinon.stub().returnsThis(),
    lean: sinon.stub().returns(result),
});

describe('notificationController (FR-N4, IFQ636A2-3)', () => {
    const userId = new mongoose.Types.ObjectId();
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
                res.json.calledWith({ message: 'Notification not found' }),
            ).to.equal(true);
            expect(findStub.called).to.equal(false);
        });

        it('returns a 404 for a valid notification id not found in DB', async () => {
            req.params.notificationId =
                new mongoose.Types.ObjectId().toString();
            const findStub = sinon.stub(Notification, 'findById');

            await markAsRead(req, res);

            expect(res.status.calledWith(404)).to.equal(true);
            expect(
                res.json.calledWith({ message: 'Notification not found' }),
            ).to.equal(true);
            expect(findStub.calledOnce).to.equal(true);
        });

        it("returns a 403, for another user's notification and does not save it", async () => {
            req.params.notificationId =
                new mongoose.Types.ObjectId().toString();
            const fakeDocument = {
                recipient: new mongoose.Types.ObjectId(),
                event: req.params.notificationId,
                read: false,
                save: sinon.stub().resolves(),
            };
            const findStub = sinon
                .stub(Notification, 'findById')
                .resolves(fakeDocument);

            await markAsRead(req, res);

            expect(res.status.calledWith(403)).to.equal(true);
            expect(
                res.json.calledWith({
                    message: 'You can only update your own notifications',
                }),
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
                save: sinon.stub().resolves(),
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
                save: sinon.stub().resolves(),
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
            expect(
                res.json.calledWith({ message: 'Database failed' }),
            ).to.equal(true);
            expect(findStub.calledOnce).to.equal(true);
        });
    });

    describe('getMyNotifications()', () => {
        it('returns user notifications, newest first', async () => {
            const fakeNotification = [
                {
                    _id: 'n1',
                    recipient: req.user._id,
                    type: NOTIFICATION_TYPES,
                    message: 'New Feedback Test 1',
                    read: false,
                },
                {
                    _id: 'n2',
                    recipient: req.user._id,
                    type: NOTIFICATION_TYPES,
                    message: 'New Feedback Test 2',
                    read: false,
                },
            ];

            const query = mockQuery(fakeNotification);
            const findStub = sinon.stub(Notification, 'find').returns(query);

            await getMyNotifications(req, res);
            expect(
                findStub.calledOnceWith({ recipient: req.user._id }),
            ).to.equal(true);

            expect(query.sort.calledWith({ createdAt: -1 })).to.equal(true);
            expect(query.limit.calledWith(50)).to.equal(true);
            expect(query.populate.calledWith('event', 'title')).to.equal(true);
            expect(query.lean.calledOnce).to.equal(true);

            expect(res.status.called).to.equal(false);
            expect(res.json.calledWith(fakeNotification)).to.equal(true);
        });

        it('returns 500 when database fails', async () => {
            const query = mockQuery();
            query.lean = sinon.stub().rejects(new Error('Database failed'));
            const findStub = sinon.stub(Notification, 'find').returns(query);

            await getMyNotifications(req, res);

            expect(res.status.calledWith(500)).to.equal(true);
            expect(findStub.calledWith({ recipient: req.user._id })).to.equal(
                true,
            );
            expect(
                res.json.calledWith({ message: 'Database failed' }),
            ).to.equal(true);
            expect(findStub.calledOnce).to.equal(true);
        });
    });

    describe('getUnreadCount()', () => {
        it('returns unread notifications for the user', async () => {
            const findStub = sinon
                .stub(Notification, 'countDocuments')
                .resolves(3);

            await getUnreadCount(req, res);
            expect(
                findStub.calledOnceWith({
                    recipient: req.user._id,
                    read: false,
                }),
            ).to.equal(true);
            expect(res.json.calledWith({ count: 3 })).to.equal(true);
            expect(res.status.called).to.equal(false);
        });

        it('returns 500 when database fails', async () => {
            const countStub = sinon
                .stub(Notification, 'countDocuments')
                .rejects(new Error('Database failed'));

            await getUnreadCount(req, res);

            expect(res.status.calledWith(500)).to.equal(true);
            expect(
                countStub.calledOnceWith({
                    recipient: req.user._id,
                    read: false,
                }),
            ).to.equal(true);
            expect(
                res.json.calledWith({ message: 'Database failed' }),
            ).to.equal(true);
            expect(countStub.calledOnce).to.equal(true);
        });
    });
});

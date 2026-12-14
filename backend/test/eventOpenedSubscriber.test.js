const { expect } = require('chai');
const sinon = require('sinon');
const User = require('../models/User');
const EventOpenedSubscriber = require('../events/subscribers/EventOpenedSubscriber');
const mongoose = require('mongoose');

const NOTIFICATION_TYPES = require('../notifications/notificationTypes');
const NotificationFactory = require('../notifications/NotificationFactory');

const mockUserQuery = (result) => ({
    select: sinon.stub().returnsThis(),
    lean: sinon.stub().resolves(result),
});

describe('EventOpenedSubscriber', () => {
    afterEach(() => sinon.restore());

    describe('update()', () => {
        it('sends one FEEDBACK_OPENED notification to each attendee (FR-N1 AC2)', async () => {
            const fakeSender = {
                send: sinon.stub().resolves(),
            };

            const subscriber = new EventOpenedSubscriber(fakeSender);
            const fakePayload = {
                eventId: new mongoose.Types.ObjectId(),
                eventTitle: 'New Feedback Test 1',
            };

            const fakeAttendees = [
                { _id: new mongoose.Types.ObjectId() },
                { _id: new mongoose.Types.ObjectId() },
            ];

            const queryUser = mockUserQuery(fakeAttendees);
            const findUserStub = sinon.stub(User, 'find').returns(queryUser);

            const createSpy = sinon.spy(NotificationFactory, 'create');

            await subscriber.update(fakePayload);

            const document1 = fakeSender.send.getCall(0).args[0].toDocument();
            const document2 = fakeSender.send.getCall(1).args[0].toDocument();

            expect(findUserStub.calledWith({ role: 'attendee' })).to.equal(
                true,
            );

            expect(document1.recipient.toString()).to.equal(
                fakeAttendees[0]._id.toString(),
            );
            expect(document2.recipient.toString()).to.equal(
                fakeAttendees[1]._id.toString(),
            );
            expect(document1.message).to.equal(
                'Feedback is now open for "New Feedback Test 1"',
            );
            expect(document2.message).to.equal(
                'Feedback is now open for "New Feedback Test 1"',
            );
            expect(document1.type).to.equal(NOTIFICATION_TYPES.FEEDBACK_OPENED);
            expect(document2.type).to.equal(NOTIFICATION_TYPES.FEEDBACK_OPENED);
            expect(createSpy.calledTwice).to.equal(true);
            expect(fakeSender.send.calledTwice).to.equal(true);
        });

        it('sends nothing when no attendees - edge case (FR-N1 AC5)', async () => {
            const fakeSender = {
                send: sinon.stub().resolves(),
            };

            const subscriber = new EventOpenedSubscriber(fakeSender);
            const fakePayload = {
                eventId: new mongoose.Types.ObjectId(),
                eventTitle: 'New Feedback Test 1',
            };

            const queryUser = mockUserQuery([]);
            const findUserStub = sinon.stub(User, 'find').returns(queryUser);

            const createSpy = sinon.spy(NotificationFactory, 'create');

            await subscriber.update(fakePayload);

            expect(findUserStub.calledWith({ role: 'attendee' })).to.equal(
                true,
            );

            expect(createSpy.called).to.equal(false);
            expect(fakeSender.send.callCount).to.equal(0);
        });

        it('still sends to other attendees when one send fails (NFR-N1)', async () => {
            const send = sinon.stub();
            send.onFirstCall().rejects(new Error('Cannot send'));
            send.onSecondCall().resolves();
            const fakeSender = { send };
            const subscriber = new EventOpenedSubscriber(fakeSender);

            const fakePayload = {
                eventId: new mongoose.Types.ObjectId(),
                eventTitle: 'New Feedback Test 1',
            };

            const fakeAttendees = [
                { _id: new mongoose.Types.ObjectId() },
                { _id: new mongoose.Types.ObjectId() },
            ];

            const queryUser = mockUserQuery(fakeAttendees);
            const findUserStub = sinon.stub(User, 'find').returns(queryUser);

            const createSpy = sinon.spy(NotificationFactory, 'create');

            await subscriber.update(fakePayload);

            const document1 = fakeSender.send.getCall(0).args[0].toDocument();

            expect(findUserStub.calledWith({ role: 'attendee' })).to.equal(
                true,
            );

            expect(document1.recipient.toString()).to.equal(
                fakeAttendees[0]._id.toString(),
            );

            expect(document1.message).to.equal(
                'Feedback is now open for "New Feedback Test 1"',
            );

            expect(document1.type).to.equal(NOTIFICATION_TYPES.FEEDBACK_OPENED);
            expect(createSpy.called).to.equal(true);
            expect(
                fakeSender.send
                    .getCall(1)
                    .args[0].toDocument()
                    .recipient.toString(),
            ).to.equal(fakeAttendees[1]._id.toString());
            expect(fakeSender.send.callCount).to.equal(2);
        });
    });
});

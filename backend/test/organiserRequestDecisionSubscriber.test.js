const { expect } = require('chai');
const sinon = require('sinon');
const mongoose = require('mongoose');
const OrganiserRequestDecisionSubscriber = require('../events/subscribers/OrganiserRequestDecisionSubscriber');
const NotificationFactory = require('../notifications/NotificationFactory');
const NOTIFICATION_TYPES = require('../notifications/notificationTypes');

describe('OrganiserRequestDecisionSubscriber  Class Test (FR-N6)', () => {
    afterEach(() => sinon.restore());

    it('sends to the user who made the request and has the request decided type', async () => {
        const fakeSender = {
            send: sinon.stub().resolves(),
        };

        const subscriber = new OrganiserRequestDecisionSubscriber(fakeSender);

        const fakePayload = {
            requestId: new mongoose.Types.ObjectId(),
            recipientId: new mongoose.Types.ObjectId(),
            decision: 'approved',
        };

        const createSpy = sinon.spy(NotificationFactory, 'create');

        await subscriber.update(fakePayload);

        expect(createSpy.calledOnce).to.equal(true);
        expect(fakeSender.send.calledOnce).to.equal(true);

        const document = fakeSender.send.firstCall.args[0];

        expect(document.getRecipient()).to.equal(fakePayload.recipientId);
        expect(document.getType()).to.equal(NOTIFICATION_TYPES.REQUEST_DECIDED);
        expect(document.buildMessage()).to.equal(
            'Your organiser request was approved. Log out and back in to start creating events.',
        );
    });
});

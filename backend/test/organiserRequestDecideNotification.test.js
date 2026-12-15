const { expect } = require('chai');
const sinon = require('sinon');
const OrganiserRequestDecideNotification = require('../notifications/types/OrganiserRequestDecideNotification');
const NOTIFICATION_TYPES = require('../notifications/notificationTypes');

describe('OrganiserRequestDecideNotification Class Test (FR-N6)', () => {
    afterEach(() => sinon.restore());

    it('sends to the user who made the request and has the request decided type', async () => {
        const fakePayload = {
            requestId: 'r1',
            recipientId: 'u1',
            decision: 'approved',
        };

        const notification = new OrganiserRequestDecideNotification(
            fakePayload,
        );

        expect(notification.getRecipient()).to.equal('u1');

        expect(notification.getType()).to.equal(
            NOTIFICATION_TYPES.REQUEST_DECIDED,
        );
    });

    it('tells the user they were approved (FR-N6 AC1)', async () => {
        const fakePayload = {
            requestId: 'r1',
            recipientId: 'u1',
            decision: 'approved',
        };

        const notification = new OrganiserRequestDecideNotification(
            fakePayload,
        );

        expect(notification.buildMessage()).to.equal(
            'Your organiser request was approved. Log out and back in to start creating events.',
        );
    });

    it('tells the user they were rejected (FR-N6 AC2)', async () => {
        const fakePayload = {
            requestId: 'r1',
            recipientId: 'u1',
            decision: 'rejected',
        };

        const notification = new OrganiserRequestDecideNotification(
            fakePayload,
        );

        expect(notification.buildMessage()).to.equal(
            'Your organiser request was rejected.',
        );
    });

    it('includes the reason when rejected with one (FR-N6 AC3)', async () => {
        const fakePayload = {
            requestId: 'r1',
            recipientId: 'u1',
            decision: 'rejected',
            decisionReason: 'Not enough detail',
        };

        const notification = new OrganiserRequestDecideNotification(
            fakePayload,
        );

        expect(notification.buildMessage()).to.equal(
            'Your organiser request was rejected. Reason: Not enough detail',
        );
    });
});

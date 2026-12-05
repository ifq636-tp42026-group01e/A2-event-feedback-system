const { expect } = require('chai');
const mongoose = require('mongoose');
const { createRoleUser } = require('../roles/userFactory');
const BaseUser = require('../roles/BaseUser');
const Attendee = require('../roles/Attendee');
const Organiser = require('../roles/Organiser');
const Admin = require('../roles/Admin');

// stub User document so test doesnt need the db
const makeUserDoc = (role) => ({
    _id: new mongoose.Types.ObjectId(),
    name: 'Test User',
    email: 'test@example.com',
    password: 'hashed-password',
    role,
});

describe('CreateRoleUser Factory Test', () => {
    it('should return an Attendee for the attendee role', () => {
        const roleUser = createRoleUser(makeUserDoc('attendee'));

        expect(roleUser).to.be.instanceOf(Attendee);
        expect(roleUser).to.be.instanceOf(BaseUser);
    });

    it('should return an Organiser for the organiser role', () => {
        const roleUser = createRoleUser(makeUserDoc('organiser'));

        expect(roleUser).to.be.instanceOf(Organiser);
        expect(roleUser).to.be.instanceOf(BaseUser);
    });

    it('should return an Admin for the admin role', () => {
        const roleUser = createRoleUser(makeUserDoc('admin'));

        expect(roleUser).to.be.instanceOf(Admin);
        expect(roleUser).to.be.instanceOf(BaseUser);
    });

    it('should throw for an unknown role', () => {
        expect(() => createRoleUser(makeUserDoc('superuser'))).to.throw(
            'Unknown role: superuser',
        );
    });

    it('should leave the password out of the auth response', () => {
        const userDoc = makeUserDoc('attendee');
        const response = createRoleUser(userDoc).toAuthResponse('token123');

        expect(response).to.deep.equal({
            id: userDoc._id.toString(),
            name: 'Test User',
            email: 'test@example.com',
            role: 'attendee',
            token: 'token123',
        });
        expect(response).to.not.have.property('password');
    });
});

describe('Role Permissions Test', () => {
    const organiserDoc = makeUserDoc('organiser');
    const organiser = createRoleUser(organiserDoc);
    const attendee = createRoleUser(makeUserDoc('attendee'));
    const admin = createRoleUser(makeUserDoc('admin'));

    const ownEvent = { organiser: organiserDoc._id };
    const otherEvent = { organiser: new mongoose.Types.ObjectId() };

    it('should let an organiser edit only their own events', () => {
        expect(organiser.canEditEvent(ownEvent)).to.be.true;
        expect(organiser.canEditEvent(otherEvent)).to.be.false;
    });

    it('should work when the event organiser is populated', () => {
        const populatedEvent = {
            organiser: { _id: organiserDoc._id, name: 'Test User' },
        };

        expect(organiser.canEditEvent(populatedEvent)).to.be.true;
    });

    it('should not let an attendee or admin edit events', () => {
        expect(attendee.canEditEvent(ownEvent)).to.be.false;
        expect(admin.canEditEvent(ownEvent)).to.be.false;
    });

    it('should only let an admin review organiser requests', () => {
        expect(admin.canReviewRequests()).to.be.true;
        expect(organiser.canReviewRequests()).to.be.false;
        expect(attendee.canReviewRequests()).to.be.false;
    });

    it('should only let an attendee request organiser access', () => {
        expect(attendee.canRequestOrganiser()).to.be.true;
        expect(organiser.canRequestOrganiser()).to.be.false;
        expect(admin.canRequestOrganiser()).to.be.false;
    });
});

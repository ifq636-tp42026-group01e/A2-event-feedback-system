const Attendee = require('./Attendee');
const Organiser = require('./Organiser');
const Admin = require('./Admin');

// Factory pattern
// picks the role class from the user's role
// so controllers ask the object what it can do instead of checking role strings
const createRoleUser = (userDoc) => {
    switch (userDoc.role) {
        case 'attendee':
            return new Attendee(userDoc);
        case 'organiser':
            return new Organiser(userDoc);
        case 'admin':
            return new Admin(userDoc);
        default:
            // unknown role errors
            throw new Error('Unknown role: ' + userDoc.role);
    }
};

module.exports = { createRoleUser };

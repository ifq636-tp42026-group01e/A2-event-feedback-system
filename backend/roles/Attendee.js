const BaseUser = require('./BaseUser');

class Attendee extends BaseUser {
    // only attendees can ask to become an organiser
    canRequestOrganiser() {
        return true;
    }
}

module.exports = Attendee;

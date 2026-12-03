const BaseUser = require('./BaseUser');

class Admin extends BaseUser {
    // admins approve or reject organiser requests (FR-E3)
    canReviewRequests() {
        return true;
    }
}

module.exports = Admin;

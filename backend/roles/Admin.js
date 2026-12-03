const BaseUser = require('./BaseUser');

class Admin extends BaseUser {
    // admins approve or reject organiser requests
    canReviewRequests() {
        return true;
    }
}

module.exports = Admin;

// Base class for the three user roles
class BaseUser {
    // app never needs the password hash so not copied from the user document
    constructor(userDoc) {
        this._id = userDoc._id;
        this.name = userDoc.name;
        this.email = userDoc.email;
        this.role = userDoc.role;
    }

    // default is no permission, each role overrides what it is allowed to do
    canEditEvent(event) {
        return false;
        // organisers only
    }

    canReviewRequests() {
        return false;
        // admins only
    }

    canRequestOrganiser() {
        return false;
        // attendees only
    }

    // login and register send back to the frontend
    toAuthResponse(token) {
        return {
            id: this._id.toString(),
            name: this.name,
            email: this.email,
            role: this.role,
            token,
        };
    }
}

module.exports = BaseUser;

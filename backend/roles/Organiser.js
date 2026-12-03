const BaseUser = require('./BaseUser');

class Organiser extends BaseUser {
    // organisers can only edit their own events
    canEditEvent(event) {
        return event.organiser.equals(this._id);
    }
}

module.exports = Organiser;

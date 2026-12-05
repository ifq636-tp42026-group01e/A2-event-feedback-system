const BaseUser = require('./BaseUser');

class Organiser extends BaseUser {
    // organisers can only edit their own events
    canEditEvent(event) {
        const organiserId = event.organiser?._id ?? event.organiser;
        return organiserId.equals(this._id);
    }
}

module.exports = Organiser;

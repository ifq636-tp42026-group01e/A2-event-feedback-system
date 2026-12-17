class EventFilter {
    constructor(events = [], activeTags = []) {
        this.events = events;
        this.activeTags = activeTags;
    }
    addTag(tag) {
        const normalised = tag.trim().toLowerCase();
        if (normalised && !this.activeTags.includes(normalised)) {
            this.activeTags.push(normalised);
        }
    }
    removeTag(tag) {
        const normalised = tag.trim().toLowerCase();
        this.activeTags = this.activeTags.filter((t) => t !== normalised);
    }
    //No active tags, all events match. Otherwise, an event matches if it has all the active tags.
    matches(event) {
        if (this.activeTags.length === 0) return true;
        const eventTags = (event.tags || []).map((t) => t.toLowerCase());
        return this.activeTags.every((tag) => eventTags.includes(tag));
    }
    apply() {
        return this.events.filter((event) => this.matches(event));
    }
}

module.exports = EventFilter;

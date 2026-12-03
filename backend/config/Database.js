// config/db.js
const mongoose = require('mongoose');

class Database {
    static #instance = null;
    #connection = null;

    constructor() {
        if (Database.#instance) throw new Error('Use Database.getInstance()');
    }

    static getInstance() {
        if (!Database.#instance) Database.#instance = new Database();
        return Database.#instance;
    }

    async connect(uri) {
        this.#connection ??= mongoose.connect(uri);
        return this.#connection;
    }
}

module.exports = Database;

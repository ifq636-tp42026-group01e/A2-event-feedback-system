// config/db.js
const mongoose = require('mongoose');

// Set strictQuery explicitly to suppress the warning
// mongoose.set('strictQuery', true);

// retry is set true by server.js
// seed and drop scripts fail fast if they can't connect
const connectDB = async (retry = false) => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB connected successfully');
    } catch (error) {
        console.error('MongoDB connection error:', error.message);
        if (!retry) {
            process.exit(1);
        }
        // keep the server running so /api/health can report the db is down
        // keeps retrying until it works
        console.log('Retrying MongoDB connection in 5 seconds...');
        setTimeout(() => connectDB(true), 5000);
    }
};

module.exports = connectDB;

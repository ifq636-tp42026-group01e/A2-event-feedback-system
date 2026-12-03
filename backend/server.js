const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
// const connectDB = require('./config/db');
const Database = require('./config/Database');
const registerSubscribers = require('./events/registerSubscriber');

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/events', require('./routes/eventRoutes'));
app.use('/api/feedback', require('./routes/feedbackRoutes'));

// Export the app object for testing
if (require.main === module) {
    const PORT = process.env.PORT || 5001;
    registerSubscribers();
    // If the file is run directly, start the server
    Database.getInstance()
        .connect(process.env.MONGO_URI)
        .then(() => console.log('MongoDB connected successfully'))
        .catch((error) => {
            console.error('MongoDB connection error:', error.message);
            process.exit(1);
        });

    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;

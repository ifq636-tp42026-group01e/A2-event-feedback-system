const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');
const registerSubscribers = require('./events/registerSubscribers');

dotenv.config();

const app = express();
app.set('trust proxy',1)
app.use(cors());
app.use(express.json());
app.use('/api/health', require(`./routes/healthRoutes`));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/events', require('./routes/eventRoutes'));
app.use('/api/feedback', require('./routes/feedbackRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/organiser-requests', require('./routes/organiserRequestRoutes'));

// Export the app object for testing
if (require.main === module) {
    const PORT = process.env.PORT || 5001;
    registerSubscribers();
    // If the file is run directly, start the server
    connectDB(true);
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;

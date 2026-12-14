const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');
const registerSubscribers = require('./events/registerSubscribers');

dotenv.config();

const app = express();

// requests come through the ALB then nginx (2 proxies)
// so req.ip is the real client and the rate limiter doesn't see everyone as the proxy
app.set('trust proxy', 2);

app.use(cors());
app.use(express.json());
app.use('/api/health', require(`./routes/healthRoutes`));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/events', require('./routes/eventRoutes'));
app.use('/api/feedback', require('./routes/feedbackRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/organiser-requests', require('./routes/organiserRequestRoutes'));

if (require.main === module) {
    const PORT = process.env.PORT || 5001;
    registerSubscribers();
    connectDB(true);
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;

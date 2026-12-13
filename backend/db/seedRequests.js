// Adds organiser requests for the My Account and admin Requests pages.
// Run npm run seed:users and npm run seed:events first, then npm run seed:requests.
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const OrganiserRequest = require('../models/OrganiserRequest');

dotenv.config();

const seedRequests = async () => {
    const { ATTENDEE_EMAIL, ADMIN_EMAIL } = process.env;

    if (!ATTENDEE_EMAIL || !ADMIN_EMAIL) {
        console.error(
            'Please set ATTENDEE_EMAIL and ADMIN_EMAIL in your .env file',
        );
        process.exit(1);
    }
    await connectDB();

    try {
        const attendee = await User.findOne({
            email: ATTENDEE_EMAIL.toLowerCase(),
        });
        const admin = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() });
        const priya = await User.findOne({ email: 'priya.patel@example.com' });

        if (!attendee || !admin || !priya) {
            console.error(
                'Users not found. Run npm run seed:users and npm run seed:events first.',
            );
        } else if (await OrganiserRequest.exists({ user: attendee._id })) {
            console.log('Seed requests already exist. Skipping creation.');
        } else {
            // Main attendee gets a rejected request, so they can send a new one in the demo and Postman.
            await OrganiserRequest.create([
                {
                    user: attendee._id,
                    reason: 'I run the weekly study group and want to collect feedback',
                    status: 'rejected',
                    decidedBy: admin._id,
                    decidedAt: new Date(),
                },
                // Priya (made by seed:events) gets a pending request for the admin to review.
                {
                    user: priya._id,
                    reason: 'Organising the coding club meetups next semester',
                },
            ]);
            console.log('Seed organiser requests created');
        }
    } catch (error) {
        console.error('Seed failed: ', error.message);
    }

    await mongoose.connection.close();
};

seedRequests();

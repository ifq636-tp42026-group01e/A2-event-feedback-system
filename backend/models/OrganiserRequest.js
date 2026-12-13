const mongoose = require('mongoose');

const organiserRequestSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        reason: { type: String, required: true, trim: true, maxlength: 255 },
        status: {
            type: String,
            enum: ['pending', 'approved', 'rejected'],
            default: 'pending',
        },
        decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        //admins optional reason, only saved
        decisionReason: { type: String, trim: true, maxlength: 255 },
        decidedAt: { type: Date },
    },
    { timestamps: true },
);

// only one pending request per user
// backs up the findOne check in the controller if two requests arrive at once
organiserRequestSchema.index(
    { user: 1 },
    { unique: true, partialFilterExpression: { status: 'pending' } },
);

module.exports = mongoose.model('OrganiserRequest', organiserRequestSchema);

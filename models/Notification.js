// models/Notification.js
const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    fileId: { type: mongoose.Schema.Types.ObjectId, ref: 'File', required: true },
    message: { type: String },
    type: { type: String, enum: ['overdue'], default: 'overdue' },
    date: { type: Date, default: Date.now },
    read: { type: Boolean, default: false },
});

module.exports = mongoose.model('Notification', notificationSchema);
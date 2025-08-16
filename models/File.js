// models/File.js
const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        trim: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    location: {
        type: String,
        required: true,
        trim: true
    },
    forDelivery: {
        type: Boolean,
        default: false
    },
    deliveryLocation: {
        type: String,
        trim: true
    },
    dueDate: {
        type: Date
    },
    category: {
        type: String,
        default: 'Other',
        trim: true
    },
    delivered: {
        type: Boolean,
        default: false
    },
    deliveredAt: {
        type: Date
    },
    photoData: {
        type: String,
        default: null
    },
    photoPublicId: {
        type: String,
        default: null
    }
}, {
    timestamps: true // Adds createdAt and updatedAt
});

module.exports = mongoose.model('File', fileSchema);
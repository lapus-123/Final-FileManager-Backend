// routes/notifications.js
const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const File = require('../models/File');

// GET all notifications
router.get('/', async (req, res) => {
    try {
        const notifications = await Notification.find().populate('fileId', 'title').sort({ date: -1 });
        res.json(notifications);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// PUT mark all as read
router.put('/read', async (req, res) => {
    try {
        await Notification.updateMany({ read: false }, { read: true });
        res.json({ message: 'All notifications marked as read' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Optional: Auto-generate overdue notifications (can be called periodically)
router.get('/check-overdue', async (req, res) => {
    const now = new Date();
    const files = await File.find({ forDelivery: true, delivered: false, dueDate: { $lt: now } });

    for (const file of files) {
        const exists = await Notification.findOne({ fileId: file._id, read: false, type: 'overdue' });
        if (!exists) {
            await Notification.create({
                fileId: file._id,
                type: 'overdue',
                message: `${file.title} is overdue! Please deliver immediately.`,
            });
        }
    }

    const notifications = await Notification.find().sort({ date: -1 });
    res.json(notifications);
});

module.exports = router;
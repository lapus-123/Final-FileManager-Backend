// routes/files.js
const express = require('express');
const router = express.Router();
const File = require('../models/File');
const Notification = require('../models/Notification');
const cloudinary = require('cloudinary').v2;

// GET all files
router.get('/', async (req, res) => {
    try {
        const files = await File.find()
            .sort({ createdAt: -1 })
            .select('-__v'); // Exclude __v field
        res.json(files);
    } catch (err) {
        console.error('GET /files error:', err);
        res.status(500).json({
            message: 'Failed to retrieve files',
            error: err.message
        });
    }
});

// POST new file
router.post('/', async (req, res) => {
    const {
        title,
        description,
        location,
        forDelivery,
        deliveryLocation,
        dueDate,
        category,
    } = req.body;

    if (!title || !location) {
        return res.status(400).json({
            message: 'Title and location are required'
        });
    }

    try {
        const file = new File({
            title,
            description,
            location,
            forDelivery: !!forDelivery,
            deliveryLocation: forDelivery ? deliveryLocation : undefined,
            dueDate: forDelivery && dueDate ? new Date(dueDate) : null,
            category: category || 'Other',
            delivered: false,
            photoData: null,
            photoPublicId: null
        });

        const savedFile = await file.save();
        res.status(201).json(savedFile);
    } catch (err) {
        console.error('File creation error:', err);
        res.status(400).json({
            message: 'Failed to create file',
            error: err.message
        });
    }
});

// PUT update file
router.put('/:id', async (req, res) => {
    try {
        const file = await File.findById(req.params.id);
        if (!file) return res.status(404).json({ message: 'File not found' });

        const {
            title,
            description,
            location,
            forDelivery,
            deliveryLocation,
            dueDate,
            category
        } = req.body;

        // Update fields safely
        if (title) file.title = title.trim();
        if (description !== undefined) file.description = description.trim();
        if (location) file.location = location.trim();

        if (forDelivery !== undefined) {
            file.forDelivery = !!forDelivery;
            file.deliveryLocation = forDelivery ? deliveryLocation?.trim() : undefined;
            file.dueDate = forDelivery && dueDate ? new Date(dueDate) : null;
        }

        if (category) file.category = category.trim();

        // Only allow delivered status change via /deliver route
        // Do not allow direct override

        const updatedFile = await file.save();
        res.json(updatedFile);
    } catch (err) {
        console.error('File update error:', err);
        res.status(400).json({
            message: 'Failed to update file',
            error: err.message
        });
    }
});
// POST upload photo to Cloudinary and update file
router.post('/:id/photo', async (req, res) => {
    const { photo } = req.body;

    console.log('📸 Photo upload request:', {
        hasPhoto: !!photo,
        photoLength: photo?.length,
        fileId: req.params.id
    });

    if (!photo) {
        return res.status(400).json({
            message: 'No photo provided in request body'
        });
    }

    // Extract MIME type from Data URL
    const mimeTypeMatch = photo.match(/^data:(image\/(jpeg|jpg|png|gif|webp));base64,/);
    if (!mimeTypeMatch) {
        return res.status(400).json({
            message: 'Invalid image format. Only JPEG, PNG, GIF, and WebP are allowed.'
        });
    }

    const mimeType = mimeTypeMatch[1];
    const extension = mimeTypeMatch[2];

    console.log('🖼️ Image type detected:', { mimeType, extension });

    try {
        const file = await File.findById(req.params.id);
        if (!file) return res.status(404).json({ message: 'File not found' });

        // Delete old photo from Cloudinary
        if (file.photoPublicId) {
            await cloudinary.uploader.destroy(file.photoPublicId)
                .catch(err => console.warn('Failed to delete old photo:', err));
        }

        // Upload new photo with validation
        const result = await cloudinary.uploader.upload(photo, {
            folder: 'file-manager',
            resource_type: 'image',
            allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
            transformation: [
                { width: 800, height: 600, crop: 'limit' },
                { quality: 'auto:good' }
            ]
        });

        // Save to file
        file.photoData = result.secure_url;
        file.photoPublicId = result.public_id;
        await file.save();

        // Return full updated file
        const updatedFile = await File.findById(req.params.id).select('-__v');
        res.json(updatedFile);
    } catch (err) {
        console.error('Photo upload error:', err);
        res.status(500).json({
            message: 'Upload failed',
            error: err.message
        });
    }
});
// POST mark as delivered
router.post('/:id/deliver', async (req, res) => {
    try {
        const file = await File.findById(req.params.id);
        if (!file) return res.status(404).json({ message: 'File not found' });

        if (file.delivered) {
            return res.status(400).json({ message: 'File already delivered' });
        }

        file.delivered = true;
        file.deliveredAt = new Date();
        const updatedFile = await file.save();

        // Mark related overdue notifications as read
        await Notification.updateMany(
            { fileId: file._id, type: 'overdue', read: false },
            { $set: { read: true } }
        );

        res.json(updatedFile);
    } catch (err) {
        console.error('Mark delivered error:', err);
        res.status(500).json({ message: err.message });
    }
});

// DELETE file
router.delete('/:id', async (req, res) => {
    try {
        const file = await File.findById(req.params.id);
        if (!file) return res.status(404).json({ message: 'File not found' });

        // Delete photo from Cloudinary
        if (file.photoPublicId) {
            await cloudinary.uploader.destroy(file.photoPublicId)
                .catch(err => console.warn('Failed to delete photo:', err));
        }

        // Remove the file
        await File.deleteOne({ _id: req.params.id });

        // Delete related notifications
        await Notification.deleteMany({ fileId: file._id });

        res.json({ message: 'File deleted successfully' });
    } catch (err) {
        console.error('Delete file error:', err);
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
// server.js
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cloudinary = require('cloudinary').v2;
const jwt = require('jsonwebtoken');

// Routes
const fileRoutes = require('./routes/files');
const categoryRoutes = require('./routes/categories');
const notificationRoutes = require('./routes/notifications');
const authRoutes = require('./routes/auth'); // ← New: Auth routes

// Models
const User = require('./models/User'); // ← Needed for auth

// Cloudinary config
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

const app = express();

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-key-change-in-production';

// Middleware
app.use(cors({
    origin: true,
    credentials: true,
    exposedHeaders: ['Content-Length', 'X-Content-Transfer-Encoding'],
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Public route - Auth
app.use('/api/auth', authRoutes);

// ✅ Make all routes public
app.use('/api/files', fileRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/notifications', notificationRoutes);

// Test route (public)
app.get('/', (req, res) => {
    res.send('<h1>🔐 File Manager Backend Running</h1><p>Use <code>/api/auth/register</code> or <code>/api/auth/login</code></p>');
});

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ Connected to MongoDB'))
    .catch((err) => console.error('❌ MongoDB connection error:', err));

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});


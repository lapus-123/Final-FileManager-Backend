// routes/auth.js
const express = require('express');
const router = express.Router();
const User = require('../models/User');

// REGISTER: POST /api/auth/register
router.post('/register', async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ message: 'Username and password are required' });
    }

    try {
        const existingUser = await User.findOne({ username });
        if (existingUser) {
            return res.status(400).json({ message: 'Username already exists' });
        }

        const user = new User({ username, password });
        await user.save();

        // ✅ No token generated
        res.status(201).json({
            message: 'User created successfully',
            user: { id: user._id, username: user.username }
        });
    } catch (err) {
        res.status(500).json({ message: 'Registration failed', error: err.message });
    }
});

// LOGIN: POST /api/auth/login
router.post('/login', async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ message: 'Username and password are required' });
    }

    try {
        const user = await User.findOne({ username });
        if (!user) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // ✅ No token generated
        res.json({
            message: 'Login successful',
            user: { id: user._id, username: user.username }
        });
    } catch (err) {
        res.status(500).json({ message: 'Login failed', error: err.message });
    }
});

module.exports = router;
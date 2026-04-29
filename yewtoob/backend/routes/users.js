// routes/users.js — User auth & profile routes
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// ── Helper: sign JWT ──────────────────────────────────────────
const signToken = (id, role) =>
  jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '7d' });

// ── Password-validation helper (mirrors the Mongoose pre-validate hook)
// Returns an array of human-readable failure messages (empty = valid).
function validatePasswordStrength(pw) {
  const errors = [];
  if (!pw || pw.length < 8)     errors.push('Password must be at least 8 characters long');
  if (!/[A-Z]/.test(pw))        errors.push('Password must contain at least one uppercase letter');
  if (!/[a-z]/.test(pw))        errors.push('Password must contain at least one lowercase letter');
  if (!/[0-9]/.test(pw))        errors.push('Password must contain at least one number');
  if (!/[!@#$%^&*()_+\-=\[\]{}|;:'",.<>?/`~]/.test(pw))
    errors.push('Password must contain at least one special character (!@#$%^&*…)');
  return errors;
}

// ── POST /api/users/signup ────────────────────────────────────
router.post('/signup', async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  // Early password strength check (gives nicer errors than Mongoose validation)
  const pwErrors = validatePasswordStrength(password);
  if (pwErrors.length > 0) {
    return res.status(400).json({ message: pwErrors.join('. ') });
  }

  try {
    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) {
      return res.status(409).json({ message: 'Username or email already taken' });
    }

    const user = await User.create({ username, email, password });
    const token = signToken(user._id, user.role);

    res.status(201).json({ token, user });
  } catch (err) {
    // Handle Mongoose validation errors gracefully
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ message: messages.join('. ') });
    }
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/users/login ─────────────────────────────────────
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    // Block suspended users
    if (user.status === 'suspended') {
      return res.status(403).json({ message: 'Your account has been suspended. Contact an administrator.' });
    }

    const match = await user.comparePassword(password);
    if (!match) return res.status(401).json({ message: 'Invalid credentials' });

    // Update last login time
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const token = signToken(user._id, user.role);
    res.json({ token, user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/users/me ─────────────────────────────────────────
router.get('/me', protect, (req, res) => {
  res.json(req.user);
});

// ── GET /api/users/:id ────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

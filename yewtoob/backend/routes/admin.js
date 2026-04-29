// routes/admin.js — Admin-only routes for platform management
const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const User = require('../models/User');
const Video = require('../models/Video');
const Comment = require('../models/Comment');
const { protect, adminOnly } = require('../middleware/auth');

// All routes below require authentication + admin role
router.use(protect, adminOnly);

// ── GET /api/admin/dashboard — Platform statistics ───────────
router.get('/dashboard', async (req, res) => {
  try {
    const [totalUsers, totalVideos, totalComments, storageAgg, recentUsers, recentVideos] =
      await Promise.all([
        User.countDocuments(),
        Video.countDocuments(),
        Comment.countDocuments(),
        Video.aggregate([{ $group: { _id: null, totalSize: { $sum: '$fileSize' } } }]),
        User.find().sort({ createdAt: -1 }).limit(5).select('username email role status createdAt lastLogin'),
        Video.find().sort({ createdAt: -1 }).limit(5).select('title uploaderName category views createdAt fileSize'),
      ]);

    const totalStorage = storageAgg.length > 0 ? storageAgg[0].totalSize : 0;

    // Aggregate views
    const viewsAgg = await Video.aggregate([{ $group: { _id: null, totalViews: { $sum: '$views' } } }]);
    const totalViews = viewsAgg.length > 0 ? viewsAgg[0].totalViews : 0;

    // Users by role
    const adminCount = await User.countDocuments({ role: 'admin' });
    const suspendedCount = await User.countDocuments({ status: 'suspended' });

    res.json({
      stats: {
        totalUsers,
        totalVideos,
        totalComments,
        totalViews,
        totalStorage,
        adminCount,
        suspendedCount,
      },
      recentUsers,
      recentVideos,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/admin/users — List all users with aggregated data
router.get('/users', async (req, res) => {
  try {
    const users = await User.find()
      .select('-password')
      .sort({ createdAt: -1 })
      .lean();

    // Attach video & comment counts for each user
    const userIds = users.map((u) => u._id);
    const [videoCounts, commentCounts] = await Promise.all([
      Video.aggregate([
        { $match: { uploader: { $in: userIds } } },
        { $group: { _id: '$uploader', count: { $sum: 1 } } },
      ]),
      Comment.aggregate([
        { $match: { author: { $in: userIds } } },
        { $group: { _id: '$author', count: { $sum: 1 } } },
      ]),
    ]);

    const vcMap = {};
    videoCounts.forEach((v) => (vcMap[v._id.toString()] = v.count));
    const ccMap = {};
    commentCounts.forEach((c) => (ccMap[c._id.toString()] = c.count));

    const enriched = users.map((u) => ({
      ...u,
      videoCount: vcMap[u._id.toString()] || 0,
      commentCount: ccMap[u._id.toString()] || 0,
    }));

    res.json(enriched);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/admin/users/:id — Single user details ───────────
router.get('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password').lean();
    if (!user) return res.status(404).json({ message: 'User not found' });

    const [videos, comments] = await Promise.all([
      Video.find({ uploader: user._id }).sort({ createdAt: -1 }).lean(),
      Comment.find({ author: user._id }).sort({ createdAt: -1 }).limit(50).lean(),
    ]);

    res.json({ ...user, videos, comments });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── PATCH /api/admin/users/:id/role — Change user role ───────
router.patch('/users/:id/role', async (req, res) => {
  const { role } = req.body;
  if (!['user', 'admin'].includes(role)) {
    return res.status(400).json({ message: 'Role must be "user" or "admin"' });
  }

  try {
    // Prevent self-demotion
    if (req.params.id === req.user._id.toString() && role !== 'admin') {
      return res.status(400).json({ message: 'You cannot demote yourself' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select('-password');

    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── PATCH /api/admin/users/:id/status — Suspend / activate ───
router.patch('/users/:id/status', async (req, res) => {
  const { status } = req.body;
  if (!['active', 'suspended'].includes(status)) {
    return res.status(400).json({ message: 'Status must be "active" or "suspended"' });
  }

  try {
    // Prevent self-suspension
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot change your own status' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).select('-password');

    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── DELETE /api/admin/users/:id — Delete user + their content ─
router.delete('/users/:id', async (req, res) => {
  try {
    // Prevent self-deletion
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot delete your own account from admin panel' });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Delete all user's videos (and their files)
    const videos = await Video.find({ uploader: user._id });
    for (const video of videos) {
      const filePath = path.join(__dirname, '..', video.videoUrl);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      if (video.thumbnailUrl) {
        const thumbPath = path.join(__dirname, '..', video.thumbnailUrl);
        if (fs.existsSync(thumbPath)) fs.unlinkSync(thumbPath);
      }
    }
    await Video.deleteMany({ uploader: user._id });

    // Delete all user's comments
    await Comment.deleteMany({ author: user._id });

    // Delete user
    await user.deleteOne();

    res.json({ message: `User "${user.username}" and all their content deleted` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/admin/videos — List all videos ──────────────────
router.get('/videos', async (req, res) => {
  try {
    const videos = await Video.find()
      .sort({ createdAt: -1 })
      .populate('uploader', 'username email')
      .lean();
    res.json(videos);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── DELETE /api/admin/videos/:id — Admin delete any video ────
router.delete('/videos/:id', async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) return res.status(404).json({ message: 'Video not found' });

    // Delete file from disk
    const filePath = path.join(__dirname, '..', video.videoUrl);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    if (video.thumbnailUrl) {
      const thumbPath = path.join(__dirname, '..', video.thumbnailUrl);
      if (fs.existsSync(thumbPath)) fs.unlinkSync(thumbPath);
    }

    await video.deleteOne();
    res.json({ message: 'Video deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

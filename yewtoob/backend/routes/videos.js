// routes/videos.js — Video CRUD + file upload routes
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Video = require('../models/Video');
const { protect } = require('../middleware/auth');

// ── Ensure upload directories exist ──────────────────────────
const videoDir = path.join(__dirname, '..', 'uploads', 'videos');
const thumbDir = path.join(__dirname, '..', 'uploads', 'thumbnails');
if (!fs.existsSync(videoDir)) fs.mkdirSync(videoDir, { recursive: true });
if (!fs.existsSync(thumbDir)) fs.mkdirSync(thumbDir, { recursive: true });

// ── Multer storage for videos ────────────────────────────────
const videoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'thumbnail') {
      cb(null, thumbDir);
    } else {
      cb(null, videoDir);
    }
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname).toLowerCase());
  },
});

// Accepted media extensions
const ALLOWED_VIDEO = /\.(mp4|webm|ogg|mov|avi|mkv|flv|wmv|3gp|m4v)$/i;
const ALLOWED_AUDIO = /\.(mp3|wav|aac|m4a|flac|wma|opus)$/i;
const ALLOWED_IMAGE = /\.(jpg|jpeg|png|gif|webp|bmp|svg)$/i;

const upload = multer({
  storage: videoStorage,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500 MB max
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();

    if (file.fieldname === 'video') {
      if (ALLOWED_VIDEO.test(ext) || ALLOWED_AUDIO.test(ext)) {
        return cb(null, true);
      }
      return cb(new Error('Unsupported media format. Accepted: mp4, webm, ogg, mov, avi, mkv, flv, wmv, 3gp, m4v, mp3, wav, aac, m4a, flac, wma, opus'));
    }

    if (file.fieldname === 'thumbnail') {
      if (ALLOWED_IMAGE.test(ext)) {
        return cb(null, true);
      }
      return cb(new Error('Thumbnail must be an image file (jpg, png, gif, webp)'));
    }

    cb(new Error('Unexpected field'));
  },
});

const uploadFields = upload.fields([
  { name: 'video', maxCount: 1 },
  { name: 'thumbnail', maxCount: 1 },
]);

// ── GET /api/videos — fetch videos with optional category & sort filters
// Query params:
//   ?category=Music          (case-insensitive, "All" or omitted = no filter)
//   ?sort=newest|trending|oldest|az  (default: newest)
router.get('/', async (req, res) => {
  try {
    const { category, sort } = req.query;

    // Build filter
    const filter = {};
    if (category && category.toLowerCase() !== 'all') {
      // Case-insensitive match — handle "Tech" chip vs "Technology" in DB
      const aliasMap = { tech: 'technology', film: 'film', autos: 'autos' };
      const resolved = aliasMap[category.toLowerCase()] || category;
      filter.category = { $regex: new RegExp(`^${resolved}$`, 'i') };
    }

    // Build sort order
    let sortOrder = { createdAt: -1 }; // default: newest
    if (sort === 'trending')  sortOrder = { views: -1 };
    else if (sort === 'oldest')    sortOrder = { createdAt: 1 };
    else if (sort === 'az')        sortOrder = { title: 1 };

    const videos = await Video.find(filter)
      .sort(sortOrder)
      .populate('uploader', 'username avatar');

    res.json(videos);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/videos/search?q=term ────────────────────────────
router.get('/search', async (req, res) => {
  const { q } = req.query;
  if (!q) return res.json([]);

  try {
    const videos = await Video.find({
      $or: [
        { title: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { tags: { $regex: q, $options: 'i' } },
      ],
    })
      .sort({ views: -1 })
      .populate('uploader', 'username avatar');

    res.json(videos);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/videos/:id — single video ───────────────────────
router.get('/:id', async (req, res) => {
  try {
    const video = await Video.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } }, // increment view count
      { new: true }
    ).populate('uploader', 'username avatar');

    if (!video) return res.status(404).json({ message: 'Video not found' });
    res.json(video);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/videos/upload — upload actual video/audio file ──
router.post('/upload', protect, (req, res) => {
  uploadFields(req, res, async (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'File too large. Maximum size is 500 MB.' });
      }
      return res.status(400).json({ message: err.message });
    }
    if (err) {
      return res.status(400).json({ message: err.message });
    }

    if (!req.files || !req.files.video || req.files.video.length === 0) {
      return res.status(400).json({ message: 'No video/audio file uploaded' });
    }

    const { title, description, tags, category } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Title is required' });
    }

    try {
      const videoFile = req.files.video[0];
      const videoUrl = `/uploads/videos/${videoFile.filename}`;

      let thumbnailUrl = '';
      if (req.files.thumbnail && req.files.thumbnail.length > 0) {
        thumbnailUrl = `/uploads/thumbnails/${req.files.thumbnail[0].filename}`;
      }

      const video = await Video.create({
        title: title.trim(),
        description: description || '',
        videoUrl,
        thumbnailUrl,
        originalFilename: videoFile.originalname,
        fileSize: videoFile.size,
        mimeType: videoFile.mimetype,
        tags: tags ? tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
        category: category || 'General',
        uploader: req.user._id,
        uploaderName: req.user.username,
      });

      res.status(201).json(video);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });
});

// ── PATCH /api/videos/:id/like ────────────────────────────────
router.patch('/:id/like', protect, async (req, res) => {
  try {
    const video = await Video.findByIdAndUpdate(
      req.params.id,
      { $inc: { likes: 1 } },
      { new: true }
    );
    if (!video) return res.status(404).json({ message: 'Video not found' });
    res.json({ likes: video.likes });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── DELETE /api/videos/:id ────────────────────────────────────
router.delete('/:id', protect, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) return res.status(404).json({ message: 'Video not found' });

    // Allow owner OR admin to delete
    const isOwner = video.uploader.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Delete file from disk
    const filePath = path.join(__dirname, '..', video.videoUrl);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    // Delete thumbnail if exists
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

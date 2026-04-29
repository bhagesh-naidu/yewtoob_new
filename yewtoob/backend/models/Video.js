// models/Video.js — Video schema
const mongoose = require('mongoose');

const videoSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: 150,
    },
    description: {
      type: String,
      default: '',
      maxlength: 2000,
    },
    // Path to the uploaded video/audio file (served from /uploads/videos/)
    videoUrl: {
      type: String,
      required: [true, 'Video file is required'],
    },
    thumbnailUrl: {
      type: String,
      default: '', // optional custom thumbnail
    },
    originalFilename: {
      type: String,
      default: '',
    },
    fileSize: {
      type: Number, // bytes
      default: 0,
    },
    mimeType: {
      type: String,
      default: '',
    },
    uploader: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    uploaderName: {
      type: String, // denormalized for quick display
    },
    views: {
      type: Number,
      default: 0,
    },
    likes: {
      type: Number,
      default: 0,
    },
    tags: [String],
    category: {
      type: String,
      default: 'General',
    },
  },
  { timestamps: true }
);

// Text index for search
videoSchema.index({ title: 'text', description: 'text', tags: 'text' });

module.exports = mongoose.model('Video', videoSchema);

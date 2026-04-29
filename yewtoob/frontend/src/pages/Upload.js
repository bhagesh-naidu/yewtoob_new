/* src/pages/Upload.js — Video file upload with drag-and-drop */
import React, { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { uploadVideoFile } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import './Upload.css';

const CATEGORIES = ['General','Music','Gaming','News','Sports','Technology','Film','Education','Autos','Travel'];

const ACCEPTED_MEDIA =
  '.mp4,.webm,.ogg,.mov,.avi,.mkv,.flv,.wmv,.3gp,.m4v,.mp3,.wav,.aac,.m4a,.flac,.wma,.opus';

const ACCEPTED_IMAGES = '.jpg,.jpeg,.png,.gif,.webp,.bmp';

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export default function Upload() {
  const { user, token } = useAuth();
  const navigate         = useNavigate();
  const fileInputRef     = useRef(null);
  const thumbInputRef    = useRef(null);

  const [videoFile, setVideoFile]   = useState(null);
  const [thumbFile, setThumbFile]   = useState(null);
  const [preview, setPreview]       = useState(null);   // object URL for preview
  const [thumbPreview, setThumbPreview] = useState(null);
  const [dragging, setDragging]     = useState(false);
  const [progress, setProgress]     = useState(0);
  const [uploading, setUploading]   = useState(false);
  const [error, setError]           = useState('');
  const [success, setSuccess]       = useState('');

  const [form, setForm] = useState({
    title: '',
    description: '',
    tags: '',
    category: 'General',
  });

  // Gate: not logged in
  if (!user) {
    return (
      <div className="upload-page">
        <div className="upload-page__gate">
          <h2>Sign in to upload</h2>
          <p>You need an account to share videos on YewToob.</p>
          <a href="/login" className="upload-page__gate-btn">Sign in</a>
        </div>
      </div>
    );
  }

  const handleFileSelect = (file) => {
    if (!file) return;
    setVideoFile(file);
    setError('');

    // Clean up old preview
    if (preview) URL.revokeObjectURL(preview);

    const url = URL.createObjectURL(file);
    setPreview(url);
  };

  const handleThumbSelect = (file) => {
    if (!file) return;
    setThumbFile(file);
    if (thumbPreview) URL.revokeObjectURL(thumbPreview);
    setThumbPreview(URL.createObjectURL(file));
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);

    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  const handleChange = (e) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const removeFile = () => {
    setVideoFile(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setProgress(0);
  };

  const removeThumb = () => {
    setThumbFile(null);
    if (thumbPreview) URL.revokeObjectURL(thumbPreview);
    setThumbPreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!videoFile) return setError('Please select a video or audio file to upload.');
    if (!form.title.trim()) return setError('Title is required.');

    const formData = new FormData();
    formData.append('video', videoFile);
    if (thumbFile) formData.append('thumbnail', thumbFile);
    formData.append('title', form.title.trim());
    formData.append('description', form.description);
    formData.append('tags', form.tags);
    formData.append('category', form.category);

    setUploading(true);
    setProgress(0);

    try {
      const video = await uploadVideoFile(formData, token, (pct) => setProgress(pct));
      setSuccess('Video uploaded successfully! Redirecting…');
      setTimeout(() => navigate(`/watch/${video._id}`), 1500);
    } catch (err) {
      setError(err.message);
      setProgress(0);
    } finally {
      setUploading(false);
    }
  };

  const isAudio = videoFile?.type?.startsWith('audio') ||
    /\.(mp3|wav|aac|m4a|flac|wma|opus)$/i.test(videoFile?.name || '');

  return (
    <main className="upload-page">
      <div className="upload-card">
        <h1 className="upload-card__title">
          <UploadIcon /> Upload Video
        </h1>
        <p className="upload-card__sub">Upload a video or audio file from your device</p>

        {error   && <div className="upload-msg upload-msg--error">{error}</div>}
        {success && <div className="upload-msg upload-msg--success">{success}</div>}

        <form className="upload-form" onSubmit={handleSubmit}>
          {/* ── Drag & Drop Zone ──────────────────────────── */}
          {!videoFile ? (
            <div
              className={`upload-dropzone${dragging ? ' upload-dropzone--active' : ''}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
            >
              <div className="upload-dropzone__icon">
                <CloudUploadIcon />
              </div>
              <p className="upload-dropzone__text">
                <strong>Drag & drop</strong> your file here, or <span className="upload-dropzone__browse">browse</span>
              </p>
              <p className="upload-dropzone__hint">
                Supports: MP4, WebM, MOV, AVI, MKV, FLV, WMV, OGG, 3GP, MP3, WAV, AAC, M4A, FLAC — up to 500 MB
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_MEDIA}
                onChange={(e) => handleFileSelect(e.target.files[0])}
                hidden
              />
            </div>
          ) : (
            <div className="upload-preview">
              <div className="upload-preview__media">
                {isAudio ? (
                  <div className="upload-preview__audio-wrap">
                    <AudioIcon />
                    <audio src={preview} controls className="upload-preview__audio" />
                  </div>
                ) : (
                  <video src={preview} controls className="upload-preview__video" />
                )}
              </div>
              <div className="upload-preview__info">
                <div className="upload-preview__name" title={videoFile.name}>
                  <FileIcon /> {videoFile.name}
                </div>
                <div className="upload-preview__meta">
                  {formatBytes(videoFile.size)} · {videoFile.type || 'Unknown type'}
                </div>
                <button type="button" className="upload-preview__remove" onClick={removeFile}>
                  ✕ Remove
                </button>
              </div>

              {/* Progress bar */}
              {uploading && (
                <div className="upload-progress">
                  <div className="upload-progress__bar">
                    <div className="upload-progress__fill" style={{ width: `${progress}%` }} />
                  </div>
                  <span className="upload-progress__text">{progress}%</span>
                </div>
              )}
            </div>
          )}

          {/* Title */}
          <div className="upload-form__field">
            <label htmlFor="title">Title <span className="req">*</span></label>
            <input
              id="title" name="title" type="text"
              value={form.title} onChange={handleChange}
              placeholder="My awesome video"
              maxLength={150} required
            />
          </div>

          {/* Thumbnail */}
          <div className="upload-form__field">
            <label>Thumbnail <small>(optional)</small></label>
            {!thumbFile ? (
              <button
                type="button"
                className="upload-thumb-btn"
                onClick={() => thumbInputRef.current?.click()}
              >
                <ImageIcon /> Choose thumbnail image
              </button>
            ) : (
              <div className="upload-thumb-preview">
                <img src={thumbPreview} alt="Thumbnail" />
                <button type="button" className="upload-preview__remove" onClick={removeThumb}>✕</button>
              </div>
            )}
            <input
              ref={thumbInputRef}
              type="file"
              accept={ACCEPTED_IMAGES}
              onChange={(e) => handleThumbSelect(e.target.files[0])}
              hidden
            />
          </div>

          {/* Description */}
          <div className="upload-form__field">
            <label htmlFor="description">Description</label>
            <textarea
              id="description" name="description"
              value={form.description} onChange={handleChange}
              placeholder="What is this video about?"
              rows={4} maxLength={2000}
            />
          </div>

          {/* Tags */}
          <div className="upload-form__field">
            <label htmlFor="tags">Tags</label>
            <input
              id="tags" name="tags" type="text"
              value={form.tags} onChange={handleChange}
              placeholder="music, vlog, tutorial (comma-separated)"
            />
          </div>

          {/* Category */}
          <div className="upload-form__field">
            <label htmlFor="category">Category</label>
            <select id="category" name="category" value={form.category} onChange={handleChange}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>

          <button type="submit" className="upload-form__submit" disabled={uploading || !videoFile}>
            {uploading ? `Uploading… ${progress}%` : 'Publish Video'}
          </button>
        </form>
      </div>
    </main>
  );
}

/* ── Icons ─────────────────────────────────────────────────── */
const UploadIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
  </svg>
);

const CloudUploadIcon = () => (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/>
    <path d="M12 12v9"/>
    <path d="m16 16-4-4-4 4"/>
  </svg>
);

const FileIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
    <polyline points="14 2 14 8 20 8"/>
  </svg>
);

const ImageIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="18" height="18" x="3" y="3" rx="2" ry="2"/>
    <circle cx="9" cy="9" r="2"/>
    <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>
  </svg>
);

const AudioIcon = () => (
  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>
  </svg>
);

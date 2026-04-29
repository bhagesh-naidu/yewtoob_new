/* src/pages/Home.js — Video feed with working category filter + sort */
import React, { useEffect, useState, useCallback } from 'react';
import VideoCard, { VideoCardSkeleton } from '../components/VideoCard';
import { getVideos } from '../utils/api';
import './Home.css';

const CHIPS = ['All', 'Music', 'Gaming', 'News', 'Sports', 'Tech', 'Film', 'Education', 'Autos'];
const SORT_OPTIONS = [
  { value: 'newest',   label: '🕐 Newest' },
  { value: 'trending', label: '🔥 Trending' },
  { value: 'oldest',   label: '📅 Oldest' },
  { value: 'az',       label: '🔤 A–Z' },
];

export default function Home() {
  const [videos,   setVideos]   = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const [category, setCategory] = useState('All');
  const [sort,     setSort]     = useState('newest');

  const fetchVideos = useCallback(() => {
    setLoading(true);
    setError('');
    getVideos({ category, sort })
      .then(setVideos)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [category, sort]);

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  const handleChip = (chip) => {
    if (chip === category) return;
    setCategory(chip);
  };

  return (
    <main className="home">

      {/* ── Filter bar ─────────────────────────────────────────── */}
      <div className="home__filterbar">
        <div className="home__chips" role="tablist" aria-label="Filter by category">
          {CHIPS.map((c) => (
            <button
              key={c}
              className={`home__chip${c === category ? ' home__chip--active' : ''}`}
              role="tab"
              aria-selected={c === category}
              onClick={() => handleChip(c)}
            >
              {c}
            </button>
          ))}
        </div>

        <select
          className="home__sort"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort videos"
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      {/* ── Category heading ────────────────────────────────────── */}
      {category !== 'All' && (
        <div className="home__cat-heading">
          <h2>{category}</h2>
          <span>{loading ? '…' : `${videos.length} video${videos.length !== 1 ? 's' : ''}`}</span>
        </div>
      )}

      {/* ── Error ───────────────────────────────────────────────── */}
      {error && (
        <div className="home__error">
          <p>⚠️ Could not load videos: {error}</p>
          <small>Make sure the backend is running on port 5000.</small>
        </div>
      )}

      {/* ── Video grid ──────────────────────────────────────────── */}
      <div className="home__grid">
        {loading
          ? Array.from({ length: 8 }).map((_, i) => <VideoCardSkeleton key={i} />)
          : videos.map((v) => <VideoCard key={v._id} video={v} />)
        }
      </div>

      {/* ── Empty state ─────────────────────────────────────────── */}
      {!loading && videos.length === 0 && !error && (
        <div className="home__empty">
          <EmptyIcon />
          <h2>No videos in {category}</h2>
          <p>Try a different category or be the first to upload something!</p>
          <button className="home__empty-reset" onClick={() => setCategory('All')}>
            Show all videos
          </button>
        </div>
      )}
    </main>
  );
}

const EmptyIcon = () => (
  <svg width="64" height="64" viewBox="0 0 64 64" fill="none" opacity="0.3">
    <rect x="8" y="12" width="48" height="40" rx="6" stroke="currentColor" strokeWidth="3"/>
    <polygon points="26,24 42,32 26,40" fill="currentColor"/>
  </svg>
);

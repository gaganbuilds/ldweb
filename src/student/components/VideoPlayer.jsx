import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Video } from 'lucide-react';

function parseVideoSource(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return { type: 'invalid' };
  const trimmed = rawUrl.trim();
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { type: 'invalid' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { type: 'invalid' };
  }

  const host = parsed.hostname.toLowerCase();

  // YouTube
  if (host.includes('youtube.com') || host === 'youtu.be') {
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = parsed.pathname.slice(1).split('/')[0];
    } else if (parsed.pathname.startsWith('/embed/')) {
      videoId = parsed.pathname.split('/embed/')[1]?.split('/')[0] || '';
    } else {
      videoId = parsed.searchParams.get('v') || '';
    }
    if (!videoId || !/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) return { type: 'invalid' };
    return { type: 'youtube', videoId };
  }

  // Vimeo
  if (host.includes('vimeo.com')) {
    const match = parsed.pathname.match(/\/(\d+)/);
    if (!match) return { type: 'invalid' };
    return { type: 'vimeo', videoId: match[1] };
  }

  // Direct HTML5 video
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname + parsed.search)) {
    return { type: 'direct', src: parsed.toString() };
  }

  return { type: 'invalid' };
}

export default function VideoPlayer({
  videoUrl,
  title,
  initialPositionSeconds = 0,
  onProgressSave,
  onAutoComplete,
}) {
  const videoRef = useRef(null);
  const lastSavedRef = useRef(0);
  const [error, setError] = useState(false);

  const source = parseVideoSource(videoUrl);

  useEffect(() => {
    setError(false);
    lastSavedRef.current = 0;
  }, [videoUrl]);

  const handleLoadedMetadata = () => {
    if (
      videoRef.current &&
      initialPositionSeconds > 3 &&
      videoRef.current.duration > initialPositionSeconds + 5
    ) {
      videoRef.current.currentTime = initialPositionSeconds;
    }
  };

  const emitProgress = (force = false) => {
    const el = videoRef.current;
    if (!el || !el.duration || !onProgressSave) return;
    const now = Date.now();
    if (!force && now - lastSavedRef.current < 10000) return; // throttle to >= 10s
    lastSavedRef.current = now;

    const pct = Math.min(100, Math.round((el.currentTime / el.duration) * 100));
    const pos = Math.floor(el.currentTime);
    if (pct >= 90 && onAutoComplete) {
      onAutoComplete(pos);
    } else {
      onProgressSave(pct, pos);
    }
  };

  if (!videoUrl) {
    return (
      <div className="ld-empty-state" style={{ padding: 36 }}>
        <Video size={28} color="#046848" />
        <h4>Video lesson pending</h4>
        <p style={{ marginBottom: 0 }}>No video URL has been attached to this lesson yet.</p>
      </div>
    );
  }

  if (source.type === 'invalid' || error) {
    return (
      <div className="ld-alert error" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <AlertCircle size={18} />
        <span>
          Unable to load this video. Supported providers: YouTube, Vimeo, or direct MP4/WebM URLs.
        </span>
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        aspectRatio: '16 / 9',
        background: '#001a11',
        borderRadius: 12,
        overflow: 'hidden',
        border: '1px solid var(--ld-border)',
      }}
    >
      {source.type === 'youtube' && (
        <iframe
          title={title || 'Course video'}
          src={`https://www.youtube-nocookie.com/embed/${source.videoId}?rel=0${
            initialPositionSeconds > 0 ? `&start=${Math.floor(initialPositionSeconds)}` : ''
          }`}
          style={{ width: '100%', height: '100%', border: 0 }}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      )}

      {source.type === 'vimeo' && (
        <iframe
          title={title || 'Course video'}
          src={`https://player.vimeo.com/video/${source.videoId}${
            initialPositionSeconds > 0 ? `#t=${Math.floor(initialPositionSeconds)}s` : ''
          }`}
          style={{ width: '100%', height: '100%', border: 0 }}
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
        />
      )}

      {source.type === 'direct' && (
        <video
          ref={videoRef}
          src={source.src}
          controls
          playsInline
          onLoadedMetadata={handleLoadedMetadata}
          onTimeUpdate={() => emitProgress(false)}
          onPause={() => emitProgress(true)}
          onSeeked={() => emitProgress(true)}
          onEnded={() => {
            if (onAutoComplete) {
              onAutoComplete(Math.floor(videoRef.current?.duration || 0));
            }
          }}
          onError={() => setError(true)}
          style={{ width: '100%', height: '100%', display: 'block', background: '#000' }}
        />
      )}
    </div>
  );
}

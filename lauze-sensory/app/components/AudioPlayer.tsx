'use client';

import { useRef, useState, useEffect, useImperativeHandle, forwardRef } from 'react';

interface Props {
  src: string;
  onPlayCountChange: (count: number) => void;
  initialPlayCount?: number;
  label?: string;
  fixed?: boolean;
}

export interface AudioPlayerHandle {
  replay: () => void;
}

function pad(n: number) {
  return String(Math.floor(n)).padStart(2, '0');
}
function fmt(s: number) {
  if (!isFinite(s) || isNaN(s)) return '0:00';
  return `${pad(s / 60)}:${pad(s % 60)}`;
}

const AudioPlayer = forwardRef<AudioPlayerHandle, Props>(function AudioPlayer({
  src,
  onPlayCountChange,
  initialPlayCount = 0,
  label,
<<<<<<< HEAD
}, ref) {
=======
  fixed = false,
}: Props) {
>>>>>>> b5ea015abe01c84c9d5c6e3321aca5d488f9136b
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);
  const playCountRef = useRef(initialPlayCount);
  const [playCountDisplay, setPlayCountDisplay] = useState(initialPlayCount);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onLoaded = () => setDuration(a.duration);
    const onTime = () => {
      setCurrent(a.currentTime);
      setProgress(a.duration ? a.currentTime / a.duration : 0);
    };
    const onEnded = () => setPlaying(false);
    a.addEventListener('loadedmetadata', onLoaded);
    a.addEventListener('timeupdate', onTime);
    a.addEventListener('ended', onEnded);
    return () => {
      a.removeEventListener('loadedmetadata', onLoaded);
      a.removeEventListener('timeupdate', onTime);
      a.removeEventListener('ended', onEnded);
    };
  }, []);

  useImperativeHandle(ref, () => ({
    replay() {
      const a = audioRef.current;
      if (!a) return;
      a.currentTime = 0;
      playCountRef.current += 1;
      setPlayCountDisplay(playCountRef.current);
      onPlayCountChange(playCountRef.current);
      a.play();
      setPlaying(true);
    },
  }));

  const toggle = () => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) {
      a.pause();
      setPlaying(false);
    } else {
      // Count only explicit play button clicks
      playCountRef.current += 1;
      setPlayCountDisplay(playCountRef.current);
      onPlayCountChange(playCountRef.current);
      a.play();
      setPlaying(true);
    }
  };

  const seek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const a = audioRef.current;
    if (!a || !a.duration) return;
    const t = parseFloat(e.target.value) * a.duration;
    a.currentTime = t;
    setProgress(parseFloat(e.target.value));
  };

  return (
    <div className={`audio-player${fixed ? ' audio-player-fixed' : ''}`}>
      {label && <div style={{ fontSize: '0.8rem', color: 'var(--label)', marginBottom: '0.5rem' }}>{label}</div>}
      <audio ref={audioRef} src={src} preload="metadata" />
      <div className="audio-controls">
        <button className="play-btn" onClick={toggle} aria-label={playing ? 'Pause' : 'Lecture'}>
          {playing ? (
            <svg width="14" height="14" viewBox="0 0 14 14">
              <rect x="1" y="1" width="4" height="12" />
              <rect x="9" y="1" width="4" height="12" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 14 14">
              <polygon points="1,1 13,7 1,13" />
            </svg>
          )}
        </button>
        <div className="progress-audio">
          <input
            type="range"
            min="0"
            max="1"
            step="0.001"
            value={progress}
            onChange={seek}
          />
          <div className="audio-time">
            <span>{fmt(current)}</span>
            <span>{fmt(duration)}</span>
          </div>
        </div>
      </div>
      <div className="play-count">Écoutes : {playCountDisplay}</div>
    </div>
  );
});

export default AudioPlayer;

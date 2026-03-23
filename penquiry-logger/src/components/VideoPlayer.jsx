import { useRef, useState, useEffect, useCallback, forwardRef, useImperativeHandle } from 'react';

const SPEEDS = [0.5, 1, 1.5, 2, 3];
const JUMPS = [-10, -5, -3, -1, 1, 3, 5, 10];

const VideoPlayer = forwardRef(function VideoPlayer({ onTimeUpdate }, ref) {
  const videoRef = useRef(null);
  const [videoSrc, setVideoSrc] = useState(null);
  const [videoName, setVideoName] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [skipIndicator, setSkipIndicator] = useState({ show: false, text: '' });
  const skipTimeoutRef = useRef(null);

  useImperativeHandle(ref, () => ({
    getCurrentTime: () => videoRef.current?.currentTime || 0,
    seekTo: (t) => { if (videoRef.current) videoRef.current.currentTime = t; },
    getVideoName: () => videoName,
    togglePlay,
    adjustSpeed,
    jump,
  }));

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (videoSrc) URL.revokeObjectURL(videoSrc);
    const url = URL.createObjectURL(file);
    setVideoSrc(url);
    setVideoName(file.name);
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v || !videoSrc) return;
    if (v.paused) { v.play(); setIsPlaying(true); }
    else { v.pause(); setIsPlaying(false); }
  }, [videoSrc]);

  const jump = useCallback((sec) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + sec));
    
    setSkipIndicator({ show: true, text: sec > 0 ? `+${sec}초` : `${sec}초` });
    if (skipTimeoutRef.current) clearTimeout(skipTimeoutRef.current);
    skipTimeoutRef.current = setTimeout(() => {
      setSkipIndicator({ show: false, text: '' });
    }, 800);
  }, []);

  const adjustSpeed = useCallback((dir) => {
    setSpeed(prev => {
      const idx = SPEEDS.indexOf(prev);
      const next = SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, idx + dir))];
      if (videoRef.current) videoRef.current.playbackRate = next;
      return next;
    });
  }, []);

  const setSpeedDirect = (s) => {
    setSpeed(s);
    if (videoRef.current) videoRef.current.playbackRate = s;
  };

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;

    if (v.readyState >= 1) {
      setDuration(v.duration);
    }

    const onTime = () => {
      setCurrentTime(v.currentTime);
      onTimeUpdate?.(v.currentTime);
    };
    const onLoaded = () => setDuration(v.duration);
    const onEnded = () => setIsPlaying(false);
    v.addEventListener('timeupdate', onTime);
    v.addEventListener('loadedmetadata', onLoaded);
    v.addEventListener('ended', onEnded);
    return () => {
      v.removeEventListener('timeupdate', onTime);
      v.removeEventListener('loadedmetadata', onLoaded);
      v.removeEventListener('ended', onEnded);
    };
  }, [onTimeUpdate, videoSrc]);

  const handleProgressClick = (e) => {
    const v = videoRef.current;
    if (!v || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    v.currentTime = ratio * duration;
  };

  const fmt = (s) => {
    const m = Math.floor(s / 60);
    const sec = (s % 60).toFixed(1);
    return `${String(m).padStart(2, '0')}:${sec.padStart(4, '0')}`;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, height: '100%' }}>
      {/* 파일 선택 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <label style={{
          padding: '4px 12px', background: '#3b82f6', color: '#fff',
          borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 500,
          whiteSpace: 'nowrap',
        }}>
          영상 열기
          <input type="file" accept="video/*" onChange={handleFileChange} style={{ display: 'none' }} />
        </label>
        {videoName && <span style={{ fontSize: 12, color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{videoName}</span>}
      </div>

      {/* 비디오 */}
      <div style={{ flex: 1, background: '#111', borderRadius: 8, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 0, position: 'relative' }}>
        {videoSrc ? (
          <video ref={videoRef} src={videoSrc} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
        ) : (
          <div style={{ color: '#6b7280', fontSize: 14 }}>영상 파일을 선택하세요</div>
        )}
        
        {/* Skip Indicator */}
        {skipIndicator.show && (
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            background: 'rgba(0,0,0,0.6)',
            color: '#fff',
            padding: '12px 24px',
            borderRadius: '12px',
            fontSize: '24px',
            fontWeight: 'bold',
            pointerEvents: 'none',
            transition: 'opacity 0.2s',
          }}>
            {skipIndicator.text}
          </div>
        )}
      </div>

      {/* 프로그레스 바 */}
      <div onClick={handleProgressClick} style={{ height: 8, background: '#e5e7eb', borderRadius: 4, cursor: 'pointer', position: 'relative' }}>
        <div style={{
          height: '100%', background: '#3b82f6', borderRadius: 4,
          width: duration ? `${(currentTime / duration) * 100}%` : '0%',
          transition: 'width 0.1s linear',
        }} />
      </div>

      {/* 컨트롤 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        {/* 재생/정지 */}
        <button onClick={togglePlay} style={btnStyle(isPlaying ? '#ef4444' : '#10b981')}>
          {isPlaying ? '⏸ 정지' : '▶ 재생'}
        </button>

        {/* 시간 표시 */}
        <span style={{ fontSize: 13, fontFamily: 'monospace', color: '#374151', minWidth: 110, fontWeight: 600 }}>
          {fmt(currentTime)} / {fmt(duration)}
        </span>

        {/* 점프 */}
        {JUMPS.map(s => (
          <button key={s} onClick={() => jump(s)} style={smallBtn}>
            {s > 0 ? `+${s}s` : `${s}s`}
          </button>
        ))}

        {/* 배속 */}
        <span style={{ fontSize: 11, color: '#6b7280', marginLeft: 4 }}>배속:</span>
        {SPEEDS.map(s => (
          <button key={s} onClick={() => setSpeedDirect(s)}
            style={{ ...smallBtn, background: speed === s ? '#3b82f6' : '#f3f4f6', color: speed === s ? '#fff' : '#374151' }}>
            {s}x
          </button>
        ))}
      </div>
    </div>
  );
});

const btnStyle = (bg) => ({
  padding: '4px 12px', background: bg, color: '#fff', border: 'none',
  borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600,
});

const smallBtn = {
  padding: '2px 6px', background: '#f3f4f6', color: '#374151', border: '1px solid #d1d5db',
  borderRadius: 4, cursor: 'pointer', fontSize: 11, fontWeight: 500,
};

export default VideoPlayer;

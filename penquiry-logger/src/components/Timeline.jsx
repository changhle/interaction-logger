import { useState, useRef, useEffect } from 'react';
import { COLORS, formatTime } from '../utils/events';

export default function Timeline({ events, onDelete, onMemoChange, onSeek, onTimestampEdit }) {
  const [editingMemo, setEditingMemo] = useState(null);
  const [editingTime, setEditingTime] = useState(null);
  const [memoText, setMemoText] = useState('');
  const [timeText, setTimeText] = useState('');
  const listRef = useRef(null);
  const memoInputRef = useRef(null);

  // 새 이벤트 추가 시 스크롤 아래로
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [events.length]);

  // 메모 입력 포커스
  useEffect(() => {
    if (editingMemo !== null && memoInputRef.current) {
      memoInputRef.current.focus();
    }
  }, [editingMemo]);

  const startMemoEdit = (evt) => {
    setEditingMemo(evt.id);
    setMemoText(evt.memo || '');
  };

  const saveMemo = (evtId) => {
    onMemoChange(evtId, memoText);
    setEditingMemo(null);
  };

  const startTimeEdit = (evt) => {
    setEditingTime(evt.id);
    setTimeText(evt.timestamp.toFixed(3));
  };

  const saveTime = (evtId) => {
    const newTime = parseFloat(timeText);
    if (!isNaN(newTime) && newTime >= 0) {
      onTimestampEdit(evtId, newTime);
    }
    setEditingTime(null);
  };

  const sorted = [...events].sort((a, b) => a.timestamp - b.timestamp);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <span style={{ fontSize: 11, color: '#9ca3af', fontWeight: 500, textTransform: 'uppercase', letterSpacing: 1 }}>
          타임라인 ({events.length}개)
        </span>
      </div>
      <div ref={listRef} style={{
        flex: 1, overflowY: 'auto', minHeight: 0,
        border: '1px solid #e5e7eb', borderRadius: 8, background: '#fafafa',
      }}>
        {sorted.length === 0 ? (
          <div style={{ padding: 20, textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
            이벤트 버튼을 클릭하거나 단축키를 눌러 기록하세요
          </div>
        ) : sorted.map((evt, i) => {
          const c = COLORS[evt.color] || COLORS.gray;
          return (
            <div key={evt.id} style={{
              display: 'flex', alignItems: 'flex-start', gap: 6, padding: '5px 8px',
              borderBottom: '1px solid #f3f4f6', fontSize: 12,
              background: i % 2 === 0 ? '#fff' : '#fafafa',
            }}>
              {/* 번호 */}
              <span style={{ color: '#9ca3af', fontSize: 10, minWidth: 20, textAlign: 'right', marginTop: 2 }}>
                {i + 1}
              </span>

              {/* 타임스탬프 */}
              {editingTime === evt.id ? (
                <input
                  value={timeText}
                  onChange={(e) => setTimeText(e.target.value)}
                  onBlur={() => saveTime(evt.id)}
                  onKeyDown={(e) => { if (e.key === 'Enter') saveTime(evt.id); if (e.key === 'Escape') setEditingTime(null); }}
                  style={{ width: 70, fontSize: 11, fontFamily: 'monospace', padding: '1px 4px', border: '1px solid #3b82f6', borderRadius: 3 }}
                  data-memo-input="true"
                />
              ) : (
                <span
                  onClick={() => onSeek(evt.timestamp)}
                  onDoubleClick={() => startTimeEdit(evt)}
                  title="클릭: 해당 시점으로 이동 | 더블클릭: 시간 수정"
                  style={{
                    fontFamily: 'monospace', fontSize: 11, color: '#3b82f6', cursor: 'pointer',
                    minWidth: 70, fontWeight: 500,
                  }}>
                  {formatTime(evt.timestamp)}
                </span>
              )}

              {/* 이벤트 라벨 */}
              <span style={{
                background: c.light, color: c.text, padding: '1px 6px', borderRadius: 4,
                fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap', border: `1px solid ${c.border}`,
              }}>
                {evt.label}
              </span>

              {/* 메모 */}
              <div style={{ flex: 1, minWidth: 0 }}>
                {editingMemo === evt.id ? (
                  <input
                    ref={memoInputRef}
                    value={memoText}
                    onChange={(e) => setMemoText(e.target.value)}
                    onBlur={() => saveMemo(evt.id)}
                    onKeyDown={(e) => { if (e.key === 'Enter') saveMemo(evt.id); if (e.key === 'Escape') setEditingMemo(null); }}
                    placeholder="메모 입력..."
                    style={{ width: '100%', fontSize: 11, padding: '1px 4px', border: '1px solid #3b82f6', borderRadius: 3 }}
                    data-memo-input="true"
                  />
                ) : (
                  <span
                    onClick={() => startMemoEdit(evt)}
                    style={{ fontSize: 11, color: evt.memo ? '#374151' : '#d1d5db', cursor: 'text' }}>
                    {evt.memo || '+ 메모'}
                  </span>
                )}
              </div>

              {/* 삭제 */}
              <button
                onClick={() => onDelete(evt.id)}
                title="삭제"
                style={{
                  background: 'none', border: 'none', color: '#d1d5db', cursor: 'pointer',
                  fontSize: 14, padding: '0 2px', lineHeight: 1,
                }}
                onMouseEnter={(e) => { e.currentTarget.style.color = '#ef4444'; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = '#d1d5db'; }}
              >×</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

import { useRef } from 'react';
import { PARTICIPANTS } from '../utils/events';

export default function Header({
  coderId, onCoderChange,
  participantId, onParticipantChange,
  version, onVersionChange,
  eventCount,
  onExportCSV, onExportJSON, onExportAllCSV, onExportAllJSON,
  onImportEvents, onClearAll,
}) {
  const fileRef = useRef(null);

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target.result;
      if (file.name.endsWith('.json')) {
        try {
          const data = JSON.parse(text);
          let events = [];
          if (Array.isArray(data) && data.length > 0 && data[0].events) {
            events = data[0].events;
          } else if (data.events) {
            events = data.events;
          } else if (Array.isArray(data)) {
            events = data; // Pure events array fallback
          }
          onImportEvents(events);
        } catch {
          alert('올바른 JSON 파일이 아닙니다.');
        }
      } else if (file.name.endsWith('.csv')) {
        try {
          const lines = text.trim().split('\n');
          if (lines.length < 2) {
            alert('빈 CSV 파일입니다.');
            return;
          }
          const headers = lines[0].split(',').map(h => h.trim());
          const events = [];
          for (let i = 1; i < lines.length; i++) {
            const rowStr = lines[i];
            if (!rowStr) continue;
            const values = [];
            let cur = '';
            let inQuote = false;
            for (const char of rowStr) {
              if (char === '"') inQuote = !inQuote;
              else if (char === ',' && !inQuote) { values.push(cur); cur = ''; }
              else cur += char;
            }
            values.push(cur);
            
            const obj = {};
            headers.forEach((h, idx) => { obj[h] = values[idx] || ''; });
            
            events.push({
              id: obj.event_id || obj.id || `evt_${Date.now()}_${i}`,
              timestamp: parseFloat(obj.timestamp_sec || obj.timestamp || 0),
              event: obj.event || '',
              label: obj.event_label || obj.label || '',
              category: obj.category || '',
              memo: obj.memo ? obj.memo.replace(/^"|"$/g, '').replace(/""/g, '"') : '',
              coderId: obj.coder || obj.coderId || '',
              color: obj.color || '',
              createdAt: obj.createdAt || new Date().toISOString(),
            });
          }
          onImportEvents(events);
        } catch (e) {
          alert('CSV 파싱 오류 발생: ' + e.message);
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12, padding: '8px 16px',
      background: '#fff', borderBottom: '1px solid #e5e7eb', flexWrap: 'wrap',
    }}>
      {/* 코더 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <label style={labelStyle}>코더</label>
        <input
          value={coderId}
          onChange={(e) => onCoderChange(e.target.value)}
          placeholder="이름/ID"
          data-memo-input="true"
          style={{ width: 80, padding: '3px 6px', border: '1px solid #d1d5db', borderRadius: 4, fontSize: 12 }}
        />
      </div>

      <div style={{ width: 1, height: 20, background: '#e5e7eb' }} />

      {/* 참여자 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <label style={labelStyle}>참여자</label>
        <select
          value={participantId}
          onChange={(e) => onParticipantChange(Number(e.target.value))}
          style={selectStyle}
        >
          {PARTICIPANTS.map(p => (
            <option key={p} value={p}>P{p}</option>
          ))}
        </select>
      </div>

      {/* 버전 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        {['V1', 'V2'].map(v => (
          <button
            key={v}
            onClick={() => onVersionChange(v)}
            style={{
              padding: '3px 12px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
              border: version === v ? '2px solid #3b82f6' : '1px solid #d1d5db',
              borderRadius: 4,
              background: version === v ? '#dbeafe' : '#fff',
              color: version === v ? '#1e40af' : '#6b7280',
            }}
          >{v}</button>
        ))}
      </div>

      <div style={{ width: 1, height: 20, background: '#e5e7eb' }} />

      {/* 이벤트 카운트 */}
      <span style={{ fontSize: 11, color: '#6b7280' }}>
        이벤트: <strong style={{ color: '#374151' }}>{eventCount}</strong>개
      </span>

      {/* 스페이서 */}
      <div style={{ flex: 1 }} />

      {/* 내보내기/가져오기 */}
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        <button onClick={onExportCSV} style={actionBtn('#10b981')} title="현재 세션 CSV">
          📥 CSV
        </button>
        <button onClick={onExportJSON} style={actionBtn('#3b82f6')} title="현재 세션 JSON">
          📥 JSON
        </button>
        {/* <button onClick={onExportAllCSV} style={actionBtn('#8b5cf6')} title="전체 데이터 CSV">
          📦 전체CSV
        </button>
        <button onClick={onExportAllJSON} style={actionBtn('#8b5cf6')} title="전체 데이터 JSON">
          📦 전체JSON
        </button> */}
        <button onClick={() => fileRef.current?.click()} style={actionBtn('#f59e0b')} title="파일 가져오기">
          📤 가져오기
        </button>
        <input ref={fileRef} type="file" accept=".json,.csv" onChange={handleImport} style={{ display: 'none' }} />
        <button onClick={onClearAll} style={actionBtn('#ef4444')} title="전체 데이터 삭제">
          🗑
        </button>
      </div>
    </div>
  );
}

const labelStyle = { fontSize: 11, color: '#6b7280', fontWeight: 500 };
const selectStyle = {
  padding: '3px 6px', border: '1px solid #d1d5db', borderRadius: 4, fontSize: 12, background: '#fff',
};
const actionBtn = (color) => ({
  padding: '3px 8px', background: color, color: '#fff', border: 'none',
  borderRadius: 4, cursor: 'pointer', fontSize: 11, fontWeight: 600,
});

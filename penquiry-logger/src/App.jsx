import { useState, useRef, useCallback, useEffect } from 'react';
import VideoPlayer from './components/VideoPlayer';
import EventButtonPanel from './components/EventButtonPanel';
import Timeline from './components/Timeline';
import Header from './components/Header';
import { useStorage } from './hooks/useStorage';
import {
  PARTICIPANTS, getEventsForVersion, generateId, formatTime,
  eventsToCSV, downloadFile,
} from './utils/events';

const DEBOUNCE_MS = 300;

export default function App() {
  const storage = useStorage();
  const videoRef = useRef(null);

  const [participantId, setParticipantId] = useState(PARTICIPANTS[0]);
  const [version, setVersion] = useState('V1');
  const [events, setEvents] = useState([]);
  const [lastEventTime, setLastEventTime] = useState(0);
  const skipSaveRef = useRef(true);
  const timeoutRef = useRef(null);

  const currentEvents = getEventsForVersion(version);

  // --- 세션 로드/저장 ---
  const saveCurrentSession = useCallback(async () => {
    if (!storage.coderId) return;
    storage.saveSession(storage.coderId, participantId, version, {
      videoFileName: videoRef.current?.getVideoName() || '',
      events,
    });

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000); // 2s timeout
      await fetch(`/api/logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ coderId: storage.coderId, participantId, version, events }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
    } catch (e) {
      console.error('서버 동기화 실패:', e);
    }
  }, [storage.coderId, storage.saveSession, participantId, version, events]);

  // 이벤트 변경 시 2초 디바운스 후 저장
  useEffect(() => {
    if (skipSaveRef.current) {
      skipSaveRef.current = false;
      return;
    }

    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    timeoutRef.current = setTimeout(() => {
      saveCurrentSession();
    }, 2000);

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [events]);

  // 세션 전환 시 로드
  const loadSession = useCallback(async (pid, ver) => {
    if (!storage.coderId) { 
      skipSaveRef.current = true;
      setEvents([]); 
      return; 
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000); // 2s timeout
      const res = await fetch(`/api/logs?coderId=${encodeURIComponent(storage.coderId)}&participantId=${encodeURIComponent(pid)}&version=${encodeURIComponent(ver)}`, {
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (data.events && data.events.length > 0) {
          skipSaveRef.current = true;
          setEvents(data.events);
          return;
        }
      }
    } catch (e) {
      console.error('서버 통신 실패 (로컬 스토리지 사용):', e);
    }

    const session = storage.loadSession(storage.coderId, pid, ver);
    skipSaveRef.current = true;
    setEvents(session?.events || []);
  }, [storage.coderId, storage.loadSession]);

  useEffect(() => {
    loadSession(participantId, version);
  }, [participantId, version, storage.coderId, loadSession]);

  // --- beforeunload 경고 ---
  useEffect(() => {
    const handler = (e) => {
      if (events.length > 0) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [events.length]);

  // --- 이벤트 기록 ---
  const recordEvent = useCallback((eventDef) => {
    const now = Date.now();
    if (now - lastEventTime < DEBOUNCE_MS) return;
    setLastEventTime(now);

    const timestamp = videoRef.current?.getCurrentTime() || 0;

    // 메모 이벤트는 프롬프트
    if (eventDef.id === 'memo') {
      const memo = window.prompt('메모를 입력하세요:');
      if (!memo) return;
      const newEvt = {
        id: generateId(),
        timestamp,
        event: eventDef.id,
        label: eventDef.label,
        category: eventDef.category,
        color: eventDef.color,
        memo,
        coderId: storage.coderId,
        createdAt: new Date().toISOString(),
      };
      setEvents(prev => [...prev, newEvt]);
      return;
    }

    const newEvt = {
      id: generateId(),
      timestamp,
      event: eventDef.id,
      label: eventDef.label,
      category: eventDef.category,
      color: eventDef.color,
      memo: '',
      coderId: storage.coderId,
      createdAt: new Date().toISOString(),
    };
    setEvents(prev => [...prev, newEvt]);
  }, [lastEventTime, storage.coderId]);

  // --- 키보드 단축키 ---
  useEffect(() => {
    const handler = (e) => {
      // 입력 필드 내에서는 무시
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
      if (e.target.getAttribute('data-memo-input')) return;

      // Ctrl 조합
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z') {
          e.preventDefault();
          setEvents(prev => prev.slice(0, -1));
          return;
        }
        if (e.key === 's') {
          e.preventDefault();
          saveCurrentSession();
          return;
        }
        if (e.key === 'e') {
          e.preventDefault();
          handleExportCSV();
          return;
        }
        return;
      }

      // 스페이스바 - 재생/정지
      if (e.code === 'Space') {
        e.preventDefault();
        videoRef.current?.togglePlay();
        return;
      }

      // 화살표 - 점프
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        videoRef.current?.jump(e.shiftKey ? -1 : -5);
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        videoRef.current?.jump(e.shiftKey ? 1 : 5);
        return;
      }

      // 대괄호 - 배속
      if (e.key === '[') { videoRef.current?.adjustSpeed(-1); return; }
      if (e.key === ']') { videoRef.current?.adjustSpeed(1); return; }

      // 이벤트 단축키
      const key = e.key.toUpperCase();
      const eventDef = currentEvents.find(ev => ev.key === key);
      if (eventDef) {
        e.preventDefault();
        recordEvent(eventDef);
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [currentEvents, recordEvent, saveCurrentSession]);

  // --- 타임라인 조작 ---
  const handleDelete = (id) => {
    setEvents(prev => prev.filter(e => e.id !== id));
  };

  const handleMemoChange = (id, memo) => {
    setEvents(prev => prev.map(e => e.id === id ? { ...e, memo } : e));
  };

  const handleTimestampEdit = (id, newTime) => {
    setEvents(prev => prev.map(e => e.id === id ? { ...e, timestamp: newTime } : e));
  };

  const handleSeek = (time) => {
    videoRef.current?.seekTo(time);
  };

  // --- 내보내기 ---
  const handleExportCSV = () => {
    const session = {
      participantId, version, coderId: storage.coderId, events,
    };
    const csv = eventsToCSV([session]);
    downloadFile(csv, `P${participantId}_${version}_${storage.coderId}.csv`);
  };

  const handleExportJSON = () => {
    const session = {
      participantId, version, coderId: storage.coderId,
      videoFileName: videoRef.current?.getVideoName() || '',
      events,
      lastModified: new Date().toISOString(),
    };
    downloadFile(JSON.stringify([session], null, 2), `P${participantId}_${version}_${storage.coderId}.json`, 'application/json');
  };

  const handleExportAllCSV = () => {
    const all = storage.getAllSessions();
    if (all.length === 0) { alert('저장된 데이터가 없습니다.'); return; }
    const csv = eventsToCSV(all);
    downloadFile(csv, `penquiry_all_${storage.coderId}_${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const handleExportAllJSON = () => {
    const all = storage.getAllSessions();
    if (all.length === 0) { alert('저장된 데이터가 없습니다.'); return; }
    downloadFile(JSON.stringify(all, null, 2), `penquiry_all_${storage.coderId}_${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
  };

  const handleImportEvents = (importedEvents) => {
    if (!Array.isArray(importedEvents)) {
      alert('올바른 이벤트 데이터가 아닙니다.');
      return;
    }
    // Set skipSaveRef to false explicitly so it gets saved to the server after 2 secs
    skipSaveRef.current = false;
    setEvents(importedEvents);
    alert(`파일에서 ${importedEvents.length}개의 이벤트를 불러왔습니다.\n(서버에 자동 동기화됩니다)`);
  };

  const handleClearAll = () => {
    if (!window.confirm('디스플레이에 있는 데이터를 모두 지울까요? (서버에 비워진 상태로 덮어씌워집니다)')) return;
    skipSaveRef.current = false;
    setEvents([]);
  };

  // --- 세션 전환 ---
  const handleParticipantChange = (pid) => {
    setParticipantId(pid);
  };

  const handleVersionChange = (ver) => {
    setVersion(ver);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#f9fafb', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }}>
      {/* 헤더 */}
      <Header
        coderId={storage.coderId}
        onCoderChange={storage.setCoderId}
        participantId={participantId}
        onParticipantChange={handleParticipantChange}
        version={version}
        onVersionChange={handleVersionChange}
        eventCount={events.length}
        onExportCSV={handleExportCSV}
        onExportJSON={handleExportJSON}
        onExportAllCSV={handleExportAllCSV}
        onExportAllJSON={handleExportAllJSON}
        onImportEvents={handleImportEvents}
        onClearAll={handleClearAll}
      />

      {/* 코더 미설정 경고 */}
      {!storage.coderId && (
        <div style={{ padding: '8px 16px', background: '#fef3c7', color: '#92400e', fontSize: 12, fontWeight: 500, textAlign: 'center' }}>
          ⚠️ 코더 이름/ID를 입력해야 데이터가 저장됩니다
        </div>
      )}

      {/* 메인 영역 */}
      <div style={{ flex: 1, display: 'flex', gap: 0, minHeight: 0, overflow: 'hidden' }}>
        {/* 왼쪽: 비디오 */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: 12, minWidth: 0 }}>
          <VideoPlayer ref={videoRef} />
        </div>

        {/* 오른쪽: 버튼 + 타임라인 */}
        <div style={{
          width: 380, minWidth: 380, display: 'flex', flexDirection: 'column',
          borderLeft: '1px solid #e5e7eb', background: '#fff', padding: 10, gap: 10,
          overflow: 'hidden',
        }}>
          {/* 인터랙션 버튼 */}
          <EventButtonPanel
            events={currentEvents}
            onEventClick={recordEvent}
            lastEventTime={lastEventTime}
          />

          {/* 구분선 */}
          <div style={{ height: 1, background: '#e5e7eb' }} />

          {/* 타임라인 */}
          <div style={{ flex: 1, minHeight: 0 }}>
            <Timeline
              events={events}
              onDelete={handleDelete}
              onMemoChange={handleMemoChange}
              onSeek={handleSeek}
              onTimestampEdit={handleTimestampEdit}
            />
          </div>
        </div>
      </div>

      {/* 하단 단축키 안내 */}
      <div style={{
        padding: '4px 16px', background: '#f3f4f6', borderTop: '1px solid #e5e7eb',
        fontSize: 10, color: '#9ca3af', display: 'flex', gap: 16, flexWrap: 'wrap',
      }}>
        <span><kbd style={kbdStyle}>Space</kbd> 재생/정지</span>
        <span><kbd style={kbdStyle}>←/→</kbd> ±5초</span>
        <span><kbd style={kbdStyle}>Shift+←/→</kbd> ±1초</span>
        <span><kbd style={kbdStyle}>[/]</kbd> 배속</span>
        <span><kbd style={kbdStyle}>Ctrl+Z</kbd> 실행취소</span>
        <span><kbd style={kbdStyle}>Ctrl+S</kbd> 저장</span>
        <span><kbd style={kbdStyle}>Ctrl+E</kbd> CSV</span>
        <span style={{ color: '#6b7280' }}>이벤트 키: 각 버튼의 키 참조</span>
      </div>
    </div>
  );
}

const kbdStyle = {
  background: '#e5e7eb', padding: '1px 4px', borderRadius: 3, fontFamily: 'monospace',
  fontSize: 10, border: '1px solid #d1d5db',
};

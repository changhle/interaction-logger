// 참여자 번호 목록
export const PARTICIPANTS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 16, 18, 19];

// 색상 맵
export const COLORS = {
  gray:   { bg: '#6b7280', light: '#f3f4f6', text: '#374151', border: '#d1d5db' },
  blue:   { bg: '#3b82f6', light: '#dbeafe', text: '#1e40af', border: '#93c5fd' },
  green:  { bg: '#10b981', light: '#d1fae5', text: '#065f46', border: '#6ee7b7' },
  yellow: { bg: '#f59e0b', light: '#fef3c7', text: '#92400e', border: '#fcd34d' },
  orange: { bg: '#f97316', light: '#ffedd5', text: '#9a3412', border: '#fdba74' },
  red:    { bg: '#ef4444', light: '#fee2e2', text: '#991b1b', border: '#fca5a5' },
  purple: { bg: '#8b5cf6', light: '#ede9fe', text: '#5b21b6', border: '#c4b5fd' },
};

// V1 이벤트 정의
export const V1_EVENTS = [
  { id: 'tool_change',     label: '도구 변경',     key: 'T', color: 'gray',   category: 'tool' },
  { id: 'sketch_start',    label: '스케치 시작',    key: 'S', color: 'blue',   category: 'sketch' },
  { id: 'sketch_end',      label: '스케치 종료',    key: 'E', color: 'blue',   category: 'sketch' },
  { id: 'qmode_on',        label: '질문모드 ON',   key: 'Q', color: 'green',  category: 'question_mode' },
  { id: 'qmode_off',       label: '질문모드 OFF',  key: 'W', color: 'green',  category: 'question_mode' },
  { id: 'question_req',    label: '질문 요청',     key: 'R', color: 'orange', category: 'question' },
  { id: 'reask_req',       label: '재질문 요청',    key: 'F', color: 'orange', category: 'question' },
  { id: 'answer_tab',      label: '답변 탭변경',    key: 'D', color: 'purple', category: 'answer' },
];

// V2 이벤트 정의
export const V2_EVENTS = [
  { id: 'tool_change',     label: '도구 변경',          key: 'T', color: 'gray',   category: 'tool' },
  { id: 'sketch_start',    label: '스케치 시작',         key: 'S', color: 'blue',   category: 'sketch' },
  { id: 'sketch_end',      label: '스케치 종료',         key: 'E', color: 'blue',   category: 'sketch' },
  { id: 'rec_presented',   label: '추천질문 제시',       key: 'P', color: 'green',  category: 'recommendation' },
  { id: 'rec_tab_term',    label: '추천탭: 용어',        key: '1', color: 'green',  category: 'recommendation' },
  { id: 'rec_tab_explain', label: '추천탭: 설명',        key: '2', color: 'green',  category: 'recommendation' },
  { id: 'rec_tab_reason',  label: '추천탭: 이유',        key: '3', color: 'green',  category: 'recommendation' },
  { id: 'rec_tab_expand',  label: '추천탭: 확장',        key: '4', color: 'green',  category: 'recommendation' },
  { id: 'rec_modify',      label: '추천질문 수정',       key: 'M', color: 'yellow', category: 'modification' },
  { id: 'mod_undo',        label: '수정 undo',          key: 'U', color: 'yellow', category: 'modification' },
  { id: 'mod_redo',        label: '수정 redo',          key: 'Y', color: 'yellow', category: 'modification' },
  { id: 'rec_question',    label: '추천질문 요청',       key: 'R', color: 'orange', category: 'question' },
  { id: 'free_question',   label: '자유질문 요청',       key: 'F', color: 'orange', category: 'question' },
  { id: 'reask_rec',       label: '재질문(추천)',        key: 'G', color: 'red',    category: 'reask' },
  { id: 'reask_free',      label: '재질문(자유)',        key: 'H', color: 'red',    category: 'reask' },
  { id: 'answer_tab',      label: '답변 탭변경',         key: 'D', color: 'purple', category: 'answer' },
];

// 공통 이벤트 (V1, V2 모두)
export const COMMON_EVENTS = [
  { id: 'scroll_page',     label: '스크롤/페이지',  key: 'A', color: 'gray',   category: 'navigation' },
  { id: 'answer_arrived',  label: '답변 도착',      key: 'V', color: 'purple', category: 'answer' },
  { id: 'memo',            label: '메모 추가',      key: 'N', color: 'gray',   category: 'memo' },
];

// V2 전용 공통 이벤트
export const V2_EXTRA_EVENTS = [
  { id: 'snapping',        label: '스냅핑 발생',    key: 'X', color: 'blue',   category: 'snapping' },
];

export function getEventsForVersion(version) {
  const base = version === 'V1' ? V1_EVENTS : V2_EVENTS;
  const extra = version === 'V2' ? [...COMMON_EVENTS, ...V2_EXTRA_EVENTS] : COMMON_EVENTS;
  return [...base, ...extra];
}

// 시간 포맷
export function formatTime(seconds) {
  if (seconds == null || isNaN(seconds)) return '00:00.000';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${secs.toFixed(3).padStart(6, '0')}`;
}

// 세션 키 생성
export function sessionKey(coderId, participantId, version) {
  return `penquiry_session_${coderId}_P${participantId}_${version}`;
}

// 고유 ID 생성
export function generateId() {
  return `evt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

// CSV 변환
export function eventsToCSV(sessions) {
  const header = 'participant,version,coder,event_id,timestamp_sec,timestamp_formatted,event,event_label,category,memo\n';
  const rows = sessions.flatMap(s =>
    s.events.map(e =>
      [
        s.participantId,
        s.version,
        s.coderId,
        e.id,
        e.timestamp.toFixed(3),
        formatTime(e.timestamp),
        e.event,
        e.label || '',
        e.category,
        `"${(e.memo || '').replace(/"/g, '""')}"`
      ].join(',')
    )
  );
  return header + rows.join('\n');
}

// 다운로드 헬퍼
export function downloadFile(content, filename, type = 'text/csv') {
  const blob = new Blob(['\uFEFF' + content], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

import { COLORS } from '../utils/events';

export default function EventButtonPanel({ events, onEventClick, lastEventTime }) {
  // 카테고리별 그룹핑
  const groups = [];
  const seen = new Set();
  for (const evt of events) {
    if (!seen.has(evt.category)) {
      seen.add(evt.category);
      groups.push({ category: evt.category, items: events.filter(e => e.category === evt.category) });
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ fontSize: 11, color: '#9ca3af', fontWeight: 500, textTransform: 'uppercase', letterSpacing: 1 }}>
        인터랙션 이벤트
      </div>
      {groups.map(g => (
        <div key={g.category} style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {g.items.map(evt => {
            const c = COLORS[evt.color];
            return (
              <button
                key={evt.id + evt.key}
                onClick={() => onEventClick(evt)}
                title={`[${evt.key}] ${evt.label}`}
                style={{
                  padding: '5px 10px',
                  background: c.light,
                  color: c.text,
                  border: `1.5px solid ${c.border}`,
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 600,
                  lineHeight: 1.2,
                  transition: 'transform 0.1s, box-shadow 0.1s',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                }}
                onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.95)'; }}
                onMouseUp={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
              >
                <kbd style={{
                  background: c.bg, color: '#fff', padding: '1px 5px', borderRadius: 3,
                  fontSize: 10, fontFamily: 'monospace', fontWeight: 700,
                }}>{evt.key}</kbd>
                {evt.label}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

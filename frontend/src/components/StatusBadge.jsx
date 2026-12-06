import React from 'react';

const LEVEL_COLOR = {
  P: '#166534',
  S: '#0c5e75',
  T: '#1e3a8a',
};

export default function StatusBadge({ levels }) {
  const list = Array.isArray(levels) ? levels : [];
  return (
    <span className="pill-group">
      {list.map((lvl) => (
        <span key={lvl} className="status-pill" style={{ backgroundColor: LEVEL_COLOR[lvl] || '#475569' }}>
          {lvl}
        </span>
      ))}
    </span>
  );
}

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

/** Read-only list viewer (songs or movies). Nothing here changes the game. */
export default function ListModal({ title, items, onClose }) {
  const [q, setQ] = useState('');
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const shown = items.filter((it) => !q || `${it.title} ${it.sub || ''}`.toLowerCase().includes(q.toLowerCase()));
  const used = items.filter((it) => it.used).length;
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal list-modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="row gap">
          <h3 className="grow" style={{ margin: 0, textAlign: 'left' }}>{title}</h3>
          <span className="muted small">{items.length - used} left · {used} used</span>
          <button className="icon-btn" onClick={onClose} title="Close"><X size={18} /></button>
        </div>
        <input className="input" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
        <ol className="list-view">
          {shown.map((it) => (
            <li key={it.key} className={it.used ? 'used' : ''}>
              <span className="lv-no">{it.no}</span>
              <span className="grow">
                <span className="lv-title">{it.title}</span>
                {it.sub && <span className="lv-sub">{it.sub}</span>}
              </span>
              {it.used && <span className="tag red">USED</span>}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

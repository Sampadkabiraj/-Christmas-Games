import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

const Ctx = createContext(null);

export function DialogProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const [toasts, setToasts] = useState([]);
  const resolver = useRef(null);
  const [typed, setTyped] = useState('');

  const confirm = useCallback((opts) => new Promise((resolve) => {
    resolver.current = resolve;
    setTyped('');
    setDialog({ confirmText: 'Confirm', cancelText: 'Cancel', danger: true, ...opts });
  }), []);

  const close = (v) => {
    setDialog(null);
    resolver.current?.(v);
    resolver.current = null;
  };

  const toast = useCallback((message, kind = 'success', ms = 3200) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), ms);
  }, []);

  useEffect(() => {
    if (!dialog) return;
    const onKey = (e) => { if (e.key === 'Escape') close(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog]);

  const needsTyping = dialog?.requireText;
  const canConfirm = !needsTyping || typed.trim().toUpperCase() === dialog.requireText;

  return (
    <Ctx.Provider value={{ confirm, toast }}>
      {children}
      {dialog && (
        <div className="modal-backdrop" onMouseDown={() => close(false)}>
          <div className="modal" role="dialog" aria-modal="true" onMouseDown={(e) => e.stopPropagation()}>
            <div className={`modal-icon ${dialog.danger ? 'danger' : ''}`}>
              {dialog.danger ? <AlertTriangle size={34} /> : <Info size={34} />}
            </div>
            <h3>{dialog.title}</h3>
            {dialog.message && <p className="muted">{dialog.message}</p>}
            {needsTyping && (
              <label className="type-confirm">
                Type <b>{dialog.requireText}</b> to confirm
                <input autoFocus value={typed} onChange={(e) => setTyped(e.target.value)} />
              </label>
            )}
            <div className="modal-actions">
              <button className="btn ghost" onClick={() => close(false)}>{dialog.cancelText}</button>
              <button
                className={`btn ${dialog.danger ? 'red' : 'green'}`}
                disabled={!canConfirm}
                autoFocus={!needsTyping}
                onClick={() => close(true)}
              >
                {dialog.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="toasts">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>
            {t.kind === 'error' ? <X size={20} /> : t.kind === 'info' ? <Info size={20} /> : <CheckCircle2 size={20} />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export const useDialogs = () => useContext(Ctx);

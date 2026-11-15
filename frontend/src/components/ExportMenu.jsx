// One Export button that opens a small menu of formats, so the toolbar shows one choice instead of three.
import { useEffect, useRef, useState } from 'react';

export default function ExportMenu({ options }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close); };
  }, [open]);

  return (
    <div className="exp" ref={box}>
      <button type="button" className="btn btn-line btn-sm" aria-haspopup="menu" aria-expanded={open} disabled={options.every((o) => o.disabled)} onClick={() => setOpen(!open)}>
        Export ▾
      </button>
      {open && (
        <div className="exp-menu" role="menu">
          {options.map((o) => (
            <button key={o.label} type="button" role="menuitem" disabled={o.disabled} onClick={() => { setOpen(false); o.onClick(); }}>{o.label}</button>
          ))}
        </div>
      )}
    </div>
  );
}

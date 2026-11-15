// Dialog behaviour: Escape closes, focus moves into the dialog and Tab stays inside it, and focus returns to what opened it.
const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

export function attachDialog(box, onClose) {
  const opener = document.activeElement;
  const items = () => [...box.querySelectorAll(FOCUSABLE)];
  if (!box.contains(document.activeElement)) (items()[0] || box).focus();
  const onKey = (e) => {
    if (e.key === 'Escape') return onClose();
    if (e.key !== 'Tab') return;
    const all = items();
    if (!all.length) return;
    const [first, last] = [all[0], all[all.length - 1]];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  document.addEventListener('keydown', onKey);
  return () => { document.removeEventListener('keydown', onKey); opener?.focus?.(); };
}

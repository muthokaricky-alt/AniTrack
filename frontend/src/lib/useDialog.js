// React hook around attachDialog: pass a ref to the dialog box and what to do on Escape.
import { useEffect, useRef } from 'react';
import { attachDialog } from './dialog.js';

export function useDialog(ref, onClose, enabled = true) {
  const close = useRef(onClose);
  close.current = onClose; // always the latest, without re-attaching
  useEffect(() => (enabled && ref.current ? attachDialog(ref.current, () => close.current()) : undefined), [ref, enabled]);
}

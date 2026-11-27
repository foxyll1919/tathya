import React, { useEffect, useRef, useState } from 'react';

/**
 * The one overlay primitive in the app.
 *
 * It owns the scrim, Escape-to-dismiss, focus move/restore, a Tab loop,
 * `role="dialog"` + `aria-modal`, and the enter/exit motion. Callers pass
 * content only — a second hand-rolled overlay would drift on all of those.
 *
 * Closing keeps the panel mounted for one short exit animation (the mirror of
 * entry, ~20% shorter). Without that the sheet would vanish mid-gesture and
 * leave a blank frame where the dismissal happened.
 *
 * Handlers are read through refs so a parent re-render (which yields a new
 * inline `onClose`) cannot re-run the focus effect and yank focus back to the
 * top of the sheet mid-interaction.
 */

const EXIT_MS = 240;
const FOCUSABLE = [
  'button:not([disabled])',
  'a[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export default function Sheet({ open, onClose, label, labelledBy, dismissible = true, children }) {
  const panelRef = useRef(null);
  const lastFocusedRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const dismissibleRef = useRef(dismissible);

  const [rendered, setRendered] = useState(open);
  const [exiting, setExiting] = useState(false);

  onCloseRef.current = onClose;
  dismissibleRef.current = dismissible;

  // Mount on open, unmount after the exit finishes.
  useEffect(() => {
    if (open) {
      setRendered(true);
      setExiting(false);
      return undefined;
    }
    if (!rendered) return undefined;

    setExiting(true);
    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const timeout = setTimeout(() => {
      setRendered(false);
      setExiting(false);
    }, reduceMotion ? 0 : EXIT_MS);

    return () => clearTimeout(timeout);
  }, [open, rendered]);

  // Accessibility contract: focus in on open, restored on close, Escape, Tab loop.
  useEffect(() => {
    if (!open) return undefined;

    lastFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const panel = panelRef.current;
    const firstFocusable = panel?.querySelector(FOCUSABLE);
    (firstFocusable || panel)?.focus({ preventScroll: true });

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (!dismissibleRef.current) return;
        event.stopPropagation();
        onCloseRef.current?.();
        return;
      }

      if (event.key !== 'Tab' || !panel) return;

      const items = Array.from(panel.querySelectorAll(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement
      );
      if (items.length === 0) return;

      const first = items[0];
      const last = items[items.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      const previous = lastFocusedRef.current;
      if (previous && document.contains(previous)) {
        previous.focus({ preventScroll: true });
      }
    };
  }, [open]);

  if (!rendered) return null;

  return (
    <>
      <div
        className={exiting ? 'scrim scrim--exit' : 'scrim'}
        onClick={dismissible && !exiting ? onClose : undefined}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        className={exiting ? 'sheet sheet--exit' : 'sheet'}
        role="dialog"
        aria-modal="true"
        aria-label={labelledBy ? undefined : label}
        aria-labelledby={labelledBy}
        tabIndex={-1}
      >
        <div className="sheet__handle" aria-hidden="true" />
        {children}
      </div>
    </>
  );
}

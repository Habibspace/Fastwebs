import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { visibleViewport } from "../visibleViewport";

const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function V3Dialog({ label, onClose, onKeyDown, children, className = "", opener }: {
  label: string;
  onClose: () => void;
  onKeyDown?: (event: KeyboardEvent<HTMLDialogElement>) => void;
  children: ReactNode;
  className?: string;
  opener?: HTMLElement | null;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const backdropDown = useRef(false);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const view = dialog.ownerDocument.defaultView;
    if (!view) return;
    const active = opener ?? dialog.ownerDocument.activeElement as HTMLElement | null;
    const embedded = Boolean(dialog.closest('[data-v3-auto-height="true"]'));
    const viewport = () => visibleViewport(view, embedded);
    let frame = 0;
    const position = () => {
      const v = viewport();
      // If the parent scrolls entirely past an embedded modal, retain its last visible position.
      if (v.height <= 0) return;
      dialog.style.setProperty("--v3-dialog-top", `${v.top + v.height / 2}px`);
      dialog.style.setProperty("--v3-dialog-height", `${Math.max(1, v.height - 28)}px`);
    };
    const queue = () => { if (!frame) frame = view.requestAnimationFrame(() => { frame = 0; position(); }); };
    const scroller = viewport().scroller;
    position();
    if (typeof dialog.showModal !== "function") return; // no unsafe imitation of a modal
    dialog.showModal();
    const initial = dialog.querySelector<HTMLElement>("[data-v3-dialog-close]");
    (initial ?? dialog).focus({ preventScroll: true });
    view.addEventListener("resize", queue, { passive: true });
    if (scroller !== view) {
      scroller.addEventListener("scroll", queue, { passive: true, capture: true });
      scroller.addEventListener("resize", queue, { passive: true });
    }
    return () => {
      if (frame) view.cancelAnimationFrame(frame);
      view.removeEventListener("resize", queue);
      if (scroller !== view) {
        scroller.removeEventListener("scroll", queue, true);
        scroller.removeEventListener("resize", queue);
      }
      if (dialog.open) dialog.close();
      if (active?.isConnected && typeof active.focus === "function") active.focus({ preventScroll: true });
    };
  }, [opener]);

  return (
    <dialog ref={ref} aria-label={label} aria-modal="true" className={"v3-dialog " + className}
      onCancel={e => { e.preventDefault(); onClose(); }}
      onPointerDown={e => { backdropDown.current = e.target === e.currentTarget; }}
      onClick={e => {
        if (backdropDown.current && e.target === e.currentTarget) onClose();
        backdropDown.current = false;
      }}
      onKeyDown={e => {
        if (e.key === "Tab") {
          const controls = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE))
            .filter(el => el.tabIndex >= 0 && el.getClientRects().length && !el.closest("[hidden]"));
          if (!controls.length) { e.preventDefault(); return; }
          const active = e.currentTarget.ownerDocument.activeElement;
          const first = controls[0], last = controls[controls.length - 1];
          if (e.shiftKey && (active === first || !e.currentTarget.contains(active))) {
            e.preventDefault(); last.focus();
          } else if (!e.shiftKey && (active === last || !e.currentTarget.contains(active))) {
            e.preventDefault(); first.focus();
          }
        }
        onKeyDown?.(e);
      }}>
      {children}
    </dialog>
  );
}

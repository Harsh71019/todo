import { useEffect, useRef, type ReactNode } from 'react';

interface BitDialogProps {
  open: boolean;
  onClose: () => void;
  ariaLabelledBy?: string;
  ariaLabel?: string;
  maxWidthClass?: string;
  children: ReactNode;
}

/**
 * Native `<dialog>` modal following Modern Web Guidance:
 * - Opens via `showModal()` for built-in top-layer promotion, inert background, focus containment, and Esc handling.
 * - Uses pointerdown/pointerup bounding-box check for light-dismiss fallback alongside `closedby="any"`.
 * - Adds explicit `onCancel` + bubble-phase `Escape` key handling so Esc always closes even when focus is on `<dialog>` or inside embedded webviews.
 */
export default function BitDialog({
  open,
  onClose,
  ariaLabelledBy,
  ariaLabel,
  maxWidthClass = 'max-w-2xl',
  children,
}: BitDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      if (!dialog.contains(document.activeElement)) {
        dialog.focus({ preventScroll: true });
      }
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const dialog = dialogRef.current;
      if (!dialog || !dialog.open) return;
      const openDialogs = document.querySelectorAll('dialog[open]');
      if (openDialogs[openDialogs.length - 1] !== dialog) return;
      e.preventDefault();
      onCloseRef.current();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  const isOutside = (e: React.PointerEvent<HTMLDialogElement>, dialog: HTMLDialogElement) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  return (
    <dialog
      ref={dialogRef}
      tabIndex={-1}
      aria-labelledby={ariaLabelledBy}
      aria-label={ariaLabel}
      {...({ closedby: 'any' } as Record<string, string>)}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={onClose}
      onPointerDown={(e) => {
        const d = dialogRef.current;
        if (d) pressedOutsideRef.current = isOutside(e, d);
      }}
      onPointerUp={(e) => {
        const d = dialogRef.current;
        if (d && pressedOutsideRef.current && isOutside(e, d)) {
          onClose();
        }
        pressedOutsideRef.current = false;
      }}
      className={`m-auto w-[min(100vw-24px,var(--dialog-max,64rem))] ${maxWidthClass} rounded-3xl border border-[var(--line)] bg-[var(--panel-solid)] p-0 text-[var(--ink)] shadow-2xl outline-none`}
    >
      {open ? children : null}
    </dialog>
  );
}

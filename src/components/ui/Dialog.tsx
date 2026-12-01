"use client";

import { useEffect, useId, useRef } from "react";
import { IconClose } from "./Icons";

/** Thin wrapper over the native <dialog>: focus trap, Esc and backdrop handling come from the browser. */
export function Dialog({
  open,
  onClose,
  title,
  wide,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  wide?: boolean;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  // Only user-initiated closes (Esc) should notify the parent, not programmatic ones.
  const openRef = useRef(open);
  openRef.current = open;

  return (
    <dialog
      ref={ref}
      className={wide ? "wide" : undefined}
      onClose={() => openRef.current && onClose()}
      aria-labelledby={titleId}
    >
      {open && (
        <>
          <div className="dlg-head row" style={{ justifyContent: "space-between", flexWrap: "nowrap" }}>
            <h2 id={titleId}>{title}</h2>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onClose}
              aria-label="Tutup panel"
            >
              <IconClose />
            </button>
          </div>
          <div className="dlg-body">{children}</div>
          {footer && <div className="dlg-foot">{footer}</div>}
        </>
      )}
    </dialog>
  );
}

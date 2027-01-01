import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

interface Props {
  message: string;
  confirmLabel?: string;
  confirmTone?: "danger" | "primary";
  align?: "right" | "left";
  onConfirm: () => void | Promise<void>;
  children: (props: {
    isOpen: boolean;
    toggle: (e: React.MouseEvent) => void;
  }) => ReactNode;
}

const POPOVER_W = 200;
const POPOVER_H = 88;

export function ConfirmPopover({
  message,
  confirmLabel = "Delete",
  confirmTone = "danger",
  align = "right",
  onConfirm,
  children
}: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(
    null
  );
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const closeOnOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const closeOnScroll = () => setOpen(false);

    document.addEventListener("mousedown", closeOnOutside);
    window.addEventListener("scroll", closeOnScroll, true);
    window.addEventListener("resize", closeOnScroll);
    return () => {
      document.removeEventListener("mousedown", closeOnOutside);
      window.removeEventListener("scroll", closeOnScroll, true);
      window.removeEventListener("resize", closeOnScroll);
    };
  }, [open]);

  function toggle(e: React.MouseEvent) {
    e.stopPropagation();
    if (open) {
      setOpen(false);
      return;
    }
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      const spaceBelow = window.innerHeight - rect.bottom;
      const top =
        spaceBelow < POPOVER_H + 16
          ? Math.max(8, rect.top - POPOVER_H - 6)
          : rect.bottom + 6;
      const rawLeft =
        align === "right" ? rect.right - POPOVER_W : rect.left;
      const left = Math.max(
        8,
        Math.min(window.innerWidth - POPOVER_W - 8, rawLeft)
      );
      setCoords({ top, left });
    }
    setOpen(true);
  }

  async function handleConfirm(e: React.MouseEvent) {
    e.stopPropagation();
    setBusy(true);
    try {
      await onConfirm();
      setOpen(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div ref={triggerRef} className="inline-flex items-center shrink-0">
      {children({ isOpen: open, toggle })}

      {open &&
        coords &&
        createPortal(
          <div
            ref={popRef}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              width: POPOVER_W
            }}
            className="z-[80] rounded-xl border border-[#e6eaf0] bg-white p-3 shadow-2xl space-y-2.5 text-[11px]"
          >
            <div className="font-semibold text-[#111317] leading-snug">
              {message}
            </div>
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpen(false);
                }}
                className="px-2.5 py-1 rounded-full border border-[#e6eaf0] bg-white text-[#64748b] font-medium hover:text-[#111317]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={(e) => void handleConfirm(e)}
                className={`px-2.5 py-1 rounded-full text-white font-semibold disabled:opacity-50 ${
                  confirmTone === "danger"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-[#111317] hover:bg-[#27272a]"
                }`}
              >
                {busy ? "..." : confirmLabel}
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

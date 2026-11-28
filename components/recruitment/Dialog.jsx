import { useEffect, useId, useRef } from "react";
import { FiX } from "react-icons/fi";

export default function Dialog({
  title,
  subtitle,
  onClose,
  busy = false,
  size = "lg",
  children,
}) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return undefined;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;
    document.body.style.overflow = "hidden";
    if (!dialog.open) {
      dialog.showModal();
    }
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, []);

  const widthClass =
    size === "sm"
      ? "max-w-lg"
      : size === "xl"
      ? "max-w-5xl"
      : "max-w-3xl";

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      data-lenis-prevent
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current && !busy) {
          onClose();
        }
      }}
      className={`m-auto w-[calc(100%-1.5rem)] ${widthClass} max-h-[calc(100dvh-2rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/65 backdrop:backdrop-blur-xs`}
    >
      <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white/95 px-6 py-4 backdrop-blur">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-lg font-bold tracking-normal text-slate-900 sm:text-xl"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-xs font-medium text-slate-500 sm:text-sm">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FiX className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5" data-lenis-prevent>
          {children}
        </div>
      </div>
    </dialog>
  );
}

"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

// ============================================================
// Types
// ============================================================

export type ConfirmVariant = "danger" | "warning" | "default";

export type ConfirmOptions = {
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  variant?: ConfirmVariant;
  /** Allow clicking the backdrop to cancel. Defaults to true. */
  dismissOnBackdrop?: boolean;
};

type ConfirmContextValue = {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
};

// ============================================================
// Context
// ============================================================

const ConfirmContext = createContext<ConfirmContextValue | undefined>(
  undefined
);

// ============================================================
// Provider — mount once at the top of the dashboard tree
// ============================================================

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<{
    options: ConfirmOptions;
    resolve: (ok: boolean) => void;
  } | null>(null);

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setDialog({ options, resolve });
    });
  }, []);

  function handleResult(ok: boolean) {
    dialog?.resolve(ok);
    setDialog(null);
  }

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      {dialog && (
        <ConfirmModal
          options={dialog.options}
          onConfirm={() => handleResult(true)}
          onCancel={() => handleResult(false)}
        />
      )}
    </ConfirmContext.Provider>
  );
}

// ============================================================
// Hook — call this from any component to show a confirm dialog
// ============================================================

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error("useConfirm must be used inside <ConfirmProvider>");
  }
  return ctx.confirm;
}

// ============================================================
// Modal component (internal)
// ============================================================

function ConfirmModal({
  options,
  onConfirm,
  onCancel,
}: {
  options: ConfirmOptions;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const {
    title,
    message,
    confirmText = "Confirm",
    cancelText = "Cancel",
    variant = "default",
    dismissOnBackdrop = true,
  } = options;

  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);

  // Lock body scroll while open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Focus the cancel button (safer default for destructive actions)
  useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  // Escape closes
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onCancel();
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onCancel]);

  // Simple focus trap
  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key !== "Tab") return;
    const modal = modalRef.current;
    if (!modal) return;
    const focusables = modal.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  const confirmStyles: Record<ConfirmVariant, string> = {
    danger:
      "bg-[#E31E24] text-white shadow-lg shadow-[#E31E24]/25 hover:bg-[#c4161c] focus:ring-[#E31E24]/30",
    warning:
      "bg-amber-500 text-white shadow-lg shadow-amber-500/25 hover:bg-amber-600 focus:ring-amber-500/30",
    default:
      "bg-[#0072CE] text-white shadow-lg shadow-[#0072CE]/25 hover:bg-[#003B7A] focus:ring-[#0072CE]/30",
  };

  const iconBoxStyles: Record<ConfirmVariant, string> = {
    danger:
      "bg-[#E31E24]/10 text-[#E31E24] dark:bg-red-500/20 dark:text-red-400",
    warning:
      "bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400",
    default:
      "bg-[#0072CE]/10 text-[#0072CE] dark:bg-blue-500/20 dark:text-blue-400",
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      aria-labelledby="confirm-title"
      aria-describedby={message ? "confirm-message" : undefined}
    >
      {/* Backdrop */}
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={dismissOnBackdrop ? onCancel : undefined}
      />

      {/* Modal */}
      <div
        ref={modalRef}
        role="alertdialog"
        aria-modal="true"
        onKeyDown={handleKeyDown}
        className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${iconBoxStyles[variant]}`}
            >
              {variant === "danger" ? (
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"
                  />
                </svg>
              ) : variant === "warning" ? (
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"
                  />
                </svg>
              ) : (
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <circle cx="12" cy="12" r="9" />
                  <path strokeLinecap="round" d="M12 8h.01M11 12h1v4h1" />
                </svg>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h2
                id="confirm-title"
                className="text-base font-semibold text-slate-900 dark:text-slate-100"
              >
                {title}
              </h2>
              {message && (
                <p
                  id="confirm-message"
                  className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400"
                >
                  {message}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50 p-3 sm:flex-row sm:justify-end sm:p-4 dark:border-slate-800 dark:bg-slate-950/50">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus:outline-none focus:ring-4 focus:ring-slate-300/40 active:scale-[0.98] sm:w-auto dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:focus:ring-slate-600/40"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`w-full rounded-lg px-4 py-2 text-sm font-semibold transition focus:outline-none focus:ring-4 active:scale-[0.98] sm:w-auto ${confirmStyles[variant]}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
} from "react";

type ModalSize = "md" | "lg" | "xl";

type Props = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  size?: ModalSize;
  /** When true, Escape / backdrop click are ignored (e.g. while submitting). */
  closeDisabled?: boolean;
};

const SIZE_CLASS: Record<ModalSize, string> = {
  md: "max-w-md",
  lg: "max-w-xl",
  xl: "max-w-2xl",
};

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function Modal({
  open,
  title,
  onClose,
  children,
  size = "md",
  closeDisabled = false,
}: Props) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const closeDisabledRef = useRef(closeDisabled);
  const wasOpenRef = useRef(false);

  onCloseRef.current = onClose;
  closeDisabledRef.current = closeDisabled;

  // Focus solo all'apertura (non a ogni re-render / cambio onClose)
  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      return;
    }

    const justOpened = !wasOpenRef.current;
    wasOpenRef.current = true;

    const previous = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;

    if (justOpened) {
      const firstField = panel?.querySelector<HTMLElement>(
        "input:not([disabled]), select:not([disabled]), textarea:not([disabled])"
      );
      const fallback = panel?.querySelector<HTMLElement>(FOCUSABLE);
      (firstField ?? fallback)?.focus();
    }

    function focusables(): HTMLElement[] {
      if (!panelRef.current) return [];
      return Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !closeDisabledRef.current) {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const nodes = focusables();
      if (nodes.length === 0) return;
      const first = nodes[0]!;
      const last = nodes[nodes.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 overflow-y-auto"
      role="presentation"
    >
      <button
        type="button"
        className="absolute inset-0 cursor-default bg-transparent border-0"
        aria-label="Chiudi dialogo"
        disabled={closeDisabled}
        tabIndex={-1}
        onClick={() => {
          if (!closeDisabled) onClose();
        }}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`card relative z-10 w-full ${SIZE_CLASS[size]} shadow-2xl my-8 max-h-[90vh] overflow-y-auto`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <h2 id={titleId} className="text-lg font-semibold mb-4" style={{ color: "var(--text)" }}>
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}

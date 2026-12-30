import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A native modal dialog that closes on Escape or on a click outside it. Call close() to close with the animation. */
export function Modal({
  onClose,
  className,
  children,
}: {
  onClose: () => void;
  className?: string;
  children: (close: () => void) => ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // Only close if the press also started outside, so dragging out of a field doesn't dismiss
  const pressedOutside = useRef(false);
  const [closing, setClosing] = useState(false);
  const close = () => setClosing(true);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  return (
    // The dialog has no padding of its own: a click that targets it can only be on the backdrop
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onPointerDown={(e) => {
        pressedOutside.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (pressedOutside.current && e.target === e.currentTarget) close();
      }}
      onAnimationEnd={(e) => {
        if (closing && e.target === e.currentTarget) onClose();
      }}
      className={cn(
        "m-auto w-[min(92vw,22rem)] overflow-hidden rounded-2xl border bg-card p-0 text-foreground backdrop:bg-black/60",
        "duration-200 backdrop:duration-200 motion-reduce:[animation-duration:1ms]",
        closing
          ? "pointer-events-none animate-out fade-out-0 zoom-out-95 slide-out-to-bottom-4 fill-mode-forwards backdrop:animate-out backdrop:fade-out-0 backdrop:fill-mode-forwards"
          : "animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-4 backdrop:animate-in backdrop:fade-in-0",
        className,
      )}
    >
      <div className="max-h-[85dvh] overflow-y-auto p-5">{children(close)}</div>
    </dialog>
  );
}

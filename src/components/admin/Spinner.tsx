/** Stands still for people who prefer reduced motion; the label still says what is happening. */
export default function Spinner({ size = 16, label, className = "" }: { size?: number; label?: string; className?: string }) {
  return (
    <span role="status" className={`inline-flex items-center gap-2 ${className}`}>
      <span aria-hidden style={{ width: size, height: size }} className="rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin" />
      {label ? <span>{label}</span> : <span className="sr-only">Loading</span>}
    </span>
  );
}

export function Mark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <path d="M2 27 L12 11 L17 18 L21 13 L30 27 Z" fill="var(--ridge-4)" />
      <path d="M12 11 L17 18 L14.5 21.5 L9 15.8 Z" fill="var(--accent)" />
      <path d="M21 13 V4.5 L26 6.5 L21 8.5" fill="none" stroke="var(--accent)" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="21" cy="13" r="1.9" fill="var(--text)" />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-[1.15rem] font-semibold tracking-tight ${className}`}>
      <Mark />
      Onboard
    </span>
  );
}

export const TAGLINE = "Repository answers that cite a file and line, or abstain.";

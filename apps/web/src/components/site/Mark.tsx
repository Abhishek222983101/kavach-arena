/** Kavach mark: a shield with a keyhole. The product's one graphic. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <path d="M12 2.2l8 3v6.1c0 4.7-3.2 8.6-8 10.5-4.8-1.9-8-5.8-8-10.5V5.2l8-3z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="12" cy="10.2" r="2.1" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 12.3v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

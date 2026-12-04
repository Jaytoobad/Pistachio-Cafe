// A small pistachio, used as a divider and as a bullet.
export default function SeedIcon({ size = 18, className = '' }) {
  return (
    <svg className={className} width={size} height={size * 1.4} viewBox="0 0 20 28" aria-hidden="true">
      <path d="M10 1C4 6 2 14 4 22c1.5 4 4 5 6 5s4.5-1 6-5c2-8 0-16-6-21Z" fill="currentColor" />
      <path d="M10 5c-2 4-2.5 10-1 17" fill="none" stroke="var(--color-cream)" strokeWidth="1.2" strokeLinecap="round" opacity=".55" />
    </svg>
  );
}

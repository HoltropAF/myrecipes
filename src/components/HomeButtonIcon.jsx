export default function HomeButtonIcon({ variant, size }) {
  if (variant === 'cookbook') {
    return <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      <circle cx="16" cy="16" r="13" opacity=".82" />
      <path d="M9 9.5h6.5c1.5 0 2.5 1 2.5 2.5v11c0-1.5-1-2.5-2.5-2.5H9v-11Zm14 0h-3c-1.2 0-2 .8-2 2.2V23c0-1.5 1-2.5 2.5-2.5H23v-11Z" />
      <path d="m16 5 1.2 2.4L20 8.5l-2.8 1.1L16 12l-1.2-2.4L12 8.5l2.8-1.1L16 5Z" fill="var(--mustard)" stroke="none" />
    </svg>
  }
  return <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" strokeWidth="2.1" />
    <path d="m16 4 3.5 8.5L28 16l-8.5 3.5L16 28l-3.5-8.5L4 16l8.5-3.5L16 4Z" fill="currentColor" />
    <circle cx="16" cy="16" r="4.3" fill="var(--mustard)" />
    <path d="m16 12.8 1.2 3.2-1.2 3.2-1.2-3.2 1.2-3.2Z" fill="#fff8f1" />
  </svg>
}

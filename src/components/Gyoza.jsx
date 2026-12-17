// The app's own gyoza, drawn once: searching with a magnifying glass in an empty
// list, and reused by the little surprises. Colours come from the theme.

const BODY = (
  <>
    <path d="M12 60c0-18 15-30 36-30s36 12 36 30c0 6-5 10-11 10H23c-6 0-11-4-11-10Z" fill="var(--parchment-dim)" />
    <path d="M28 40l3 9M39 35l2 10M50 34l1 10M61 35l-1 10M71 39l-3 9" opacity=".55" />
  </>
)

/** The searching gyoza, as the content of an svg (viewBox 0 0 96 96). */
export function SearchGyozaShapes() {
  return (
    <>
      {BODY}
      <circle cx="56" cy="54" r="15" fill="var(--card)" fillOpacity=".7" />
      <path d="m67 65 17 17" strokeWidth="3.2" />
      <circle cx="40" cy="52" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="47" cy="52" r="1.6" fill="currentColor" stroke="none" />
    </>
  )
}

/** A small gyoza on its own: searching (with the glass) or walking (with feet). */
export function Gyoza({ glass = false, ...props }) {
  return (
    <svg viewBox="0 8 96 80" width="74" height="62" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}>
      {glass ? <SearchGyozaShapes /> : (
        <>
          {BODY}
          <path d="M34 70l-3 10M62 70l3 10M45 61q3 3 6 0" />
          <circle cx="40" cy="55" r="1.8" fill="currentColor" stroke="none" />
          <circle cx="56" cy="55" r="1.8" fill="currentColor" stroke="none" />
        </>
      )}
    </svg>
  )
}

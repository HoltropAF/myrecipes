// The spinning-gyoza loading indicator.

export default function LoadingGyoza({ label = 'loading…' }) {
  return (
    <div role="status" style={{ textAlign: 'center', padding: '40px 0' }}>
      <div className="loading-gyoza loading-gyoza--spin" aria-hidden="true" style={{ fontSize: 28, display: 'inline-block' }}>🥟</div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--charcoal-soft)', marginTop: 8 }}>{label}</div>
    </div>
  )
}

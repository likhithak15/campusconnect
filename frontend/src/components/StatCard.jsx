export default function StatCard({ label, value, hint, icon: Icon, accent = false }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        {Icon && (
          <div className={`stat-icon ${accent ? 'accent' : ''}`}>
            <Icon size={17} strokeWidth={2} />
          </div>
        )}
      </div>
      <div className="stat-value">{value}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  );
}

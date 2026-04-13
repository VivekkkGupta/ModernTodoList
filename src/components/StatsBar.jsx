export default function StatsBar({ total, completed, progress }) {
  const active = total - completed

  return (
    <div className="stats-bar">
      <div className="stats-row">
        <div className="stat">
          <div className="stat-num">{total}</div>
          <div className="stat-label">Total</div>
        </div>
        <div className="stat">
          <div className="stat-num amber">{active}</div>
          <div className="stat-label">Active</div>
        </div>
        <div className="stat">
          <div className="stat-num green">{completed}</div>
          <div className="stat-label">Done</div>
        </div>
        <div className="stat">
          <div className="stat-num">{progress}%</div>
          <div className="stat-label">Progress</div>
        </div>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>
    </div>
  )
}

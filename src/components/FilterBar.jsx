export default function FilterBar({
  filterStatus, setFilterStatus,
  filterPriority, setFilterPriority,
  filterTag, setFilterTag,
  tags, onClearCompleted, completedCount
}) {
  return (
    <div className="filter-bar">
      <div className="filter-group">
        <span className="filter-label">Status</span>
        {['all', 'active', 'completed'].map(s => (
          <button key={s} className={`chip ${filterStatus === s ? 'active' : ''}`}
            onClick={() => setFilterStatus(s)}>
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      <div className="divider" />

      <div className="filter-group">
        <span className="filter-label">Priority</span>
        {['all', 'high', 'medium', 'low'].map(p => (
          <button key={p} className={`chip priority-${p} ${filterPriority === p ? 'active' : ''}`}
            onClick={() => setFilterPriority(p)}>
            {p.charAt(0).toUpperCase() + p.slice(1)}
          </button>
        ))}
      </div>

      <div className="divider" />

      <div className="filter-group">
        <span className="filter-label">Tag</span>
        <button className={`chip ${filterTag === 'all' ? 'active' : ''}`}
          onClick={() => setFilterTag('all')}>All</button>
        {tags.map(t => (
          <button key={t} className={`chip ${filterTag === t ? 'active' : ''}`}
            onClick={() => setFilterTag(t)}>{t}</button>
        ))}
      </div>

      {completedCount > 0 && (
        <button className="btn-clear" onClick={onClearCompleted}>
          Clear {completedCount} done
        </button>
      )}
    </div>
  )
}

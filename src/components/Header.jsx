export default function Header({ darkMode, setDarkMode, search, setSearch, onAdd, view, setView }) {
  return (
    <header className="header">
      <div className="header-brand">
        <div className="brand-mark">✦</div>
        <div className="brand-text">
          <h1>Vivek's Tasks</h1>
          <span>Powered by Supabase</span>
        </div>
      </div>

      <nav className="nav-tabs">
        <button className={`nav-tab ${view === 'tasks' ? 'active' : ''}`} onClick={() => setView('tasks')}>
          Tasks
        </button>
        <button className={`nav-tab ${view === 'timeline' ? 'active' : ''}`} onClick={() => setView('timeline')}>
          Timeline
        </button>
        <button className={`nav-tab ${view === 'heatmap' ? 'active' : ''}`} onClick={() => setView('heatmap')}>
          Heatmap
        </button>
      </nav>

      {view === 'tasks' && (
        <div className="search-wrap">
          <span className="search-icon">🔍</span>
          <input
            className="search-input"
            type="text"
            placeholder="Search tasks..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      )}

      <button className="btn-icon" onClick={() => setDarkMode(d => !d)} title="Toggle theme">
        {darkMode ? '☀️' : '🌙'}
      </button>

      <button className="btn-add" onClick={onAdd}>
        <span style={{ fontSize: 18, lineHeight: 1 }}>+</span>
        <span>Add Task</span>
      </button>
    </header>
  )
}

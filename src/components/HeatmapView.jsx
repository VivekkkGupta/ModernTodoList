import { useState, useEffect } from 'react'
import { supabase } from '../supabase'
import {
  format, subDays, addDays, startOfWeek, isSameDay, parseISO,
} from 'date-fns'

const CELL = 14   // px
const GAP  = 3    // px
const WEEK_W = CELL + GAP

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/* How many completed tasks → shade level 0-4 */
function shadeLevel(count, max) {
  if (!count) return 0
  const ratio = count / Math.max(max, 1)
  if (ratio <= 0.15) return 1
  if (ratio <= 0.35) return 2
  if (ratio <= 0.65) return 3
  return 4
}

const SHADE_COLORS = {
  light: ['#e8e4f8', '#c4b5f4', '#a78bfa', '#7c3aed', '#4c1d95'],
  dark:  ['#1e1a2e', '#3b2d6e', '#5b3baa', '#7c3aed', '#a855f7'],
}

function calculateStreak(data) {
  let streak = 0
  let d = new Date()
  while (true) {
    const key = format(d, 'yyyy-MM-dd')
    if (!data[key]) break
    streak++
    d = subDays(d, 1)
  }
  return streak
}

export default function HeatmapView() {
  const [counts, setCounts]     = useState({})   // { 'yyyy-MM-dd': number }
  const [loading, setLoading]   = useState(true)
  const [tooltip, setTooltip]   = useState(null) // { x, y, date, count }
  const [isDark, setIsDark]     = useState(
    document.documentElement.getAttribute('data-theme') === 'dark'
  )

  useEffect(() => {
    const obs = new MutationObserver(() => {
      setIsDark(document.documentElement.getAttribute('data-theme') === 'dark')
    })
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => obs.disconnect()
  }, [])

  useEffect(() => { fetchData() }, [])

  async function fetchData() {
    setLoading(true)
    const { data, error } = await supabase
      .from('todos')
      .select('completed_at')
      .eq('completed', true)
      .not('completed_at', 'is', null)

    if (!error && data) {
      const map = {}
      data.forEach(row => {
        const key = format(parseISO(row.completed_at), 'yyyy-MM-dd')
        map[key] = (map[key] || 0) + 1
      })
      setCounts(map)
    }
    setLoading(false)
  }

  /* Build the week grid — 53 columns going back ~1 year */
  const today = new Date()
  const gridStart = startOfWeek(subDays(today, 364), { weekStartsOn: 0 })

  const weeks = []
  let cur = new Date(gridStart)
  while (cur <= today) {
    const week = []
    for (let d = 0; d < 7; d++) {
      if (cur <= today) week.push(new Date(cur))
      cur = addDays(cur, 1)
    }
    if (week.length) weeks.push(week)
  }

  const maxCount = Math.max(...Object.values(counts), 1)
  const palette  = isDark ? SHADE_COLORS.dark : SHADE_COLORS.light

  /* Month labels — one per month transition */
  const monthLabels = []
  let lastMonth = -1
  weeks.forEach((week, wi) => {
    const m = week[0].getMonth()
    if (m !== lastMonth) {
      monthLabels.push({ label: format(week[0], 'MMM'), col: wi })
      lastMonth = m
    }
  })

  /* Summary stats */
  const totalCompleted = Object.values(counts).reduce((a, b) => a + b, 0)
  const activeDays     = Object.keys(counts).length
  const streak         = calculateStreak(counts)

  return (
    <div className="hm-page">
      <div className="hm-header">
        <h2 className="hm-title">Activity Heatmap</h2>
        <p className="hm-subtitle">Tasks completed each day over the past year</p>
      </div>

      {/* Stats */}
      <div className="hm-stats">
        {[
          { num: totalCompleted, label: 'Total Completed' },
          { num: activeDays,     label: 'Active Days' },
          { num: streak,         label: 'Current Streak' },
          { num: maxCount,       label: 'Best Day' },
        ].map(s => (
          <div key={s.label} className="hm-stat-card">
            <div className="hm-stat-num">{s.num}</div>
            <div className="hm-stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="empty-state"><div className="loader" /><p>Loading heatmap…</p></div>
      ) : (
        <div className="hm-card">
          <div className="hm-inner" style={{ overflowX: 'auto' }}>
            {/* Month label row */}
            <div className="hm-month-row" style={{ paddingLeft: 32 }}>
              {monthLabels.map((m, i) => {
                const nextCol = monthLabels[i + 1]?.col ?? weeks.length
                const width   = (nextCol - m.col) * WEEK_W
                return (
                  <div key={i} style={{ width, flexShrink: 0 }}>
                    <span className="hm-month-lbl">{m.label}</span>
                  </div>
                )
              })}
            </div>

            {/* Day-name + grid body */}
            <div className="hm-body">
              {/* Day labels */}
              <div className="hm-day-col">
                {DAY_LABELS.map((d, i) => (
                  <div key={d} className="hm-day-lbl" style={{ height: CELL, marginBottom: GAP }}>
                    {i % 2 === 1 ? d : ''}
                  </div>
                ))}
              </div>

              {/* Week columns */}
              <div className="hm-weeks">
                {weeks.map((week, wi) => (
                  <div key={wi} className="hm-week" style={{ gap: GAP }}>
                    {week.map(day => {
                      const key    = format(day, 'yyyy-MM-dd')
                      const count  = counts[key] || 0
                      const shade  = shadeLevel(count, maxCount)
                      const isNow  = isSameDay(day, today)
                      return (
                        <div
                          key={key}
                          className={`hm-cell ${isNow ? 'hm-cell-today' : ''}`}
                          style={{
                            width: CELL,
                            height: CELL,
                            background: palette[shade],
                            marginBottom: GAP,
                          }}
                          onMouseEnter={e => setTooltip({ x: e.clientX, y: e.clientY, date: day, count })}
                          onMouseMove={e  => setTooltip(t => t ? { ...t, x: e.clientX, y: e.clientY } : null)}
                          onMouseLeave={() => setTooltip(null)}
                        />
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Legend */}
            <div className="hm-legend">
              <span className="hm-legend-lbl">Less</span>
              {palette.map((color, i) => (
                <div key={i} className="hm-legend-cell" style={{ background: color }} />
              ))}
              <span className="hm-legend-lbl">More</span>
            </div>
          </div>
        </div>
      )}

      {/* Tooltip */}
      {tooltip && (
        <div
          className="hm-tooltip"
          style={{ left: tooltip.x + 14, top: tooltip.y - 48 }}
        >
          <strong>{format(tooltip.date, 'MMMM d, yyyy')}</strong>
          <span>
            {tooltip.count === 0
              ? 'No tasks completed'
              : `${tooltip.count} task${tooltip.count > 1 ? 's' : ''} completed`}
          </span>
        </div>
      )}
    </div>
  )
}

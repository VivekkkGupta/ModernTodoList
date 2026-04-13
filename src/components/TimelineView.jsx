import { useState } from 'react'
import {
  DndContext, DragOverlay,
  useDraggable, useDroppable,
  PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { format, addDays, subDays, parseISO, isPast, isToday } from 'date-fns'

const HOURS = Array.from({ length: 24 }, (_, i) => i)

/* ── Draggable card shown in the left todo list ── */
function ListCard({ todo }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `list-${todo.id}`,
    data: { todo, source: 'list' },
  })
  const isOverdue = todo.due_date && !todo.completed && isPast(parseISO(todo.due_date))
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), opacity: isDragging ? 0.25 : 1 }}
      className={`tl-card priority-${todo.priority || 'low'} ${todo.completed ? 'tl-card-done' : ''}`}
      {...listeners} {...attributes}
    >
      <span className={`tl-dot tl-dot-${todo.priority || 'low'}`} />
      <div className="tl-card-body">
        <span className="tl-card-title">{todo.title}</span>
        <div className="tl-card-meta">
          {todo.tags?.slice(0, 1).map(t => (
            <span key={t} className="tl-tag">{t}</span>
          ))}
          {todo.due_date && (
            <span className={`tl-due ${isOverdue ? 'tl-overdue' : ''}`}>
              {isOverdue ? '⚠️' : '📅'} {format(parseISO(todo.due_date), 'MMM d')}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

/* ── Scheduled task block inside the timeline ── */
function ScheduledCard({ todo, onUnschedule }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `scheduled-${todo.id}`,
    data: { todo, source: 'timeline' },
  })
  return (
    <div className="tl-scheduled-row">
      <div
        ref={setNodeRef}
        style={{ transform: CSS.Translate.toString(transform), opacity: isDragging ? 0.25 : 1 }}
        className={`tl-scheduled priority-${todo.priority || 'low'}`}
        {...listeners} {...attributes}
      >
        <span className={`tl-dot tl-dot-${todo.priority || 'low'}`} />
        <span className="tl-card-title">{todo.title}</span>
      </div>
      <button
        className="tl-unschedule-btn"
        onClick={() => onUnschedule(todo.id)}
        title="Remove from timeline"
      >×</button>
    </div>
  )
}

/* ── One droppable hour slot in the timeline ── */
function TimeSlot({ hour, todos, onUnschedule }) {
  const { setNodeRef, isOver } = useDroppable({
    id: `slot-${hour}`,
    data: { hour },
  })

  const label = `${String(hour).padStart(2, '0')}:00`
  const isWorkHour = hour >= 9 && hour < 18
  const isNightHour = hour < 6 || hour >= 22
  const isCurrentHour = new Date().getHours() === hour

  return (
    <div
      ref={setNodeRef}
      className={`tl-slot ${isOver ? 'tl-slot-over' : ''} ${isCurrentHour ? 'tl-slot-current' : ''}`}
    >
      <div className={`tl-time-label ${isWorkHour ? 'tl-work' : ''} ${isNightHour ? 'tl-night' : ''}`}>
        {label}
      </div>
      <div className="tl-slot-body">
        {todos.map(todo => (
          <ScheduledCard key={todo.id} todo={todo} onUnschedule={onUnschedule} />
        ))}
        {todos.length === 0 && isOver && (
          <div className="tl-drop-hint">Drop here</div>
        )}
      </div>
    </div>
  )
}

/* ── Ghost shown while dragging ── */
function DragGhost({ todo }) {
  if (!todo) return null
  return (
    <div className={`tl-card priority-${todo.priority || 'low'} tl-ghost`}>
      <span className={`tl-dot tl-dot-${todo.priority || 'low'}`} />
      <span className="tl-card-title">{todo.title}</span>
    </div>
  )
}

/* ── Main Timeline View ── */
export default function TimelineView({ todos, onUpdateTodo }) {
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [activeTodo, setActiveTodo] = useState(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  )

  const dateStr = format(selectedDate, 'yyyy-MM-dd')

  /* Split: left = not scheduled for this date, right = scheduled for this date */
  const listTodos = todos.filter(t => t.scheduled_date !== dateStr)
  const scheduledToday = todos.filter(t => t.scheduled_date === dateStr)

  function getSlotTodos(hour) {
    return scheduledToday.filter(t => {
      if (!t.scheduled_time) return false
      return parseInt(t.scheduled_time.split(':')[0], 10) === hour
    })
  }

  function handleDragStart(e) {
    setActiveTodo(e.active.data.current?.todo ?? null)
  }

  function handleDragEnd(e) {
    const { active, over } = e
    setActiveTodo(null)
    if (!over) return

    const todo = active.data.current?.todo
    const overId = String(over.id)
    if (!todo || !overId.startsWith('slot-')) return

    const hour = over.data.current?.hour
    if (hour === undefined) return

    onUpdateTodo(todo.id, {
      scheduled_date: dateStr,
      scheduled_time: `${String(hour).padStart(2, '0')}:00:00`,
    })
  }

  function handleUnschedule(todoId) {
    onUpdateTodo(todoId, { scheduled_date: null, scheduled_time: null })
  }

  const todayLabel = isToday(selectedDate) ? 'Today' : null

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="tl-layout">

        {/* ── LEFT: Todo list ── */}
        <div className="tl-left">
          <div className="tl-panel-header">
            <span>All Tasks</span>
            <span className="tl-count-badge">{listTodos.length}</span>
          </div>
          <div className="tl-task-list">
            {listTodos.length === 0 ? (
              <div className="tl-empty-msg">All tasks placed on timeline!</div>
            ) : (
              listTodos.map(todo => <ListCard key={todo.id} todo={todo} />)
            )}
          </div>
          <div className="tl-left-footer">
            <span>Drag a task onto the timeline →</span>
          </div>
        </div>

        {/* ── RIGHT: 24-hour timeline ── */}
        <div className="tl-right">
          {/* Date navigation */}
          <div className="tl-date-nav">
            <button className="tl-nav-btn" onClick={() => setSelectedDate(d => subDays(d, 1))} title="Previous day">
              ‹
            </button>
            <div className="tl-date-info">
              <span className="tl-date-day">
                {todayLabel ?? format(selectedDate, 'EEEE')}
              </span>
              <span className="tl-date-full">{format(selectedDate, 'MMMM d, yyyy')}</span>
            </div>
            <button className="tl-nav-btn" onClick={() => setSelectedDate(d => addDays(d, 1))} title="Next day">
              ›
            </button>
            {!isToday(selectedDate) && (
              <button className="tl-today-btn" onClick={() => setSelectedDate(new Date())}>
                Today
              </button>
            )}
            <div className="tl-scheduled-count">
              <span>{scheduledToday.length} scheduled</span>
            </div>
          </div>

          {/* Scrollable 24h slots */}
          <div className="tl-timeline">
            {HOURS.map(hour => (
              <TimeSlot
                key={hour}
                hour={hour}
                todos={getSlotTodos(hour)}
                onUnschedule={handleUnschedule}
              />
            ))}
          </div>
        </div>
      </div>

      <DragOverlay dropAnimation={null}>
        <DragGhost todo={activeTodo} />
      </DragOverlay>
    </DndContext>
  )
}

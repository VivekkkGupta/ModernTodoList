import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { format, isPast, parseISO } from 'date-fns'

export default function TodoItem({ todo, onToggle, onEdit, onDelete }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: todo.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 99 : 'auto',
  }

  const isOverdue = todo.due_date && !todo.completed && isPast(parseISO(todo.due_date))

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`todo-item priority-${todo.priority || 'low'} ${todo.completed ? 'completed' : ''}`}
    >
      <div className="drag-handle" {...attributes} {...listeners} title="Drag to reorder">⠿</div>

      <div
        className={`checkbox ${todo.completed ? 'checked' : ''}`}
        onClick={onToggle}
        role="checkbox"
        aria-checked={todo.completed}
        tabIndex={0}
        onKeyDown={e => e.key === 'Enter' && onToggle()}
      />

      <div className="todo-content">
        <div className="todo-title">{todo.title}</div>
        {todo.description && <div className="todo-desc">{todo.description}</div>}
        <div className="todo-meta">
          <span className={`priority-badge ${todo.priority || 'low'}`}>
            {todo.priority === 'high' ? '🔴' : todo.priority === 'medium' ? '🟡' : '🟢'} {todo.priority}
          </span>
          {todo.tags && todo.tags.map(tag => (
            <span key={tag} className={`tag tag-${tag} tag-default`}>{tag}</span>
          ))}
          {todo.due_date && (
            <span className={`due-date ${isOverdue ? 'overdue' : ''}`}>
              {isOverdue ? '⚠️' : '📅'} {format(parseISO(todo.due_date), 'MMM d, yyyy')}
            </span>
          )}
        </div>
      </div>

      <div className="todo-actions">
        <button className="action-btn" onClick={onEdit} title="Edit">✏️</button>
        <button className="action-btn delete" onClick={onDelete} title="Delete">🗑️</button>
      </div>
    </div>
  )
}

import { useState, useEffect, useMemo } from 'react'
import { supabase } from './supabase'
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core'
import {
  arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import TodoItem from './components/TodoItem'
import AddTodoModal from './components/AddTodoModal'
import Header from './components/Header'
import FilterBar from './components/FilterBar'
import StatsBar from './components/StatsBar'
import TimelineView from './components/TimelineView'
import HeatmapView from './components/HeatmapView'
import './App.css'

export const TAGS = ['Work', 'Personal', 'TCS', 'Learning', 'Health', 'Finance']
export const PRIORITIES = ['high', 'medium', 'low']

export default function App() {
  const [todos, setTodos] = useState([])
  const [loading, setLoading] = useState(true)
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('theme') === 'dark')
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterPriority, setFilterPriority] = useState('all')
  const [filterTag, setFilterTag] = useState('all')
  const [showModal, setShowModal] = useState(false)
  const [editTodo, setEditTodo] = useState(null)
  const [view, setView] = useState('tasks') // 'tasks' | 'timeline' | 'heatmap'

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light')
    localStorage.setItem('theme', darkMode ? 'dark' : 'light')
  }, [darkMode])

  useEffect(() => {
    fetchTodos()
    const channel = supabase
      .channel('todos')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'todos' }, fetchTodos)
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [])

  async function fetchTodos() {
    try {
      const { data, error } = await supabase
        .from('todos').select('*').order('position', { ascending: true })
      if (!error) setTodos(data || [])
    } catch (e) {
      console.error('Failed to fetch todos:', e)
    } finally {
      setLoading(false)
    }
  }

  async function addTodo(todo) {
    const maxPos = todos.length > 0 ? Math.max(...todos.map(t => t.position || 0)) : 0
    await supabase.from('todos').insert([{ ...todo, position: maxPos + 1 }])
    fetchTodos()
  }

  async function updateTodo(id, updates) {
    // Auto-manage completed_at when toggling completion
    if ('completed' in updates) {
      updates = {
        ...updates,
        completed_at: updates.completed ? new Date().toISOString() : null,
      }
    }
    await supabase.from('todos').update(updates).eq('id', id)
    fetchTodos()
  }

  async function deleteTodo(id) {
    await supabase.from('todos').delete().eq('id', id)
    fetchTodos()
  }

  async function clearCompleted() {
    const ids = todos.filter(t => t.completed).map(t => t.id)
    if (ids.length) { await supabase.from('todos').delete().in('id', ids); fetchTodos() }
  }

  async function handleDragEnd(event) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = todos.findIndex(t => t.id === active.id)
    const newIndex = todos.findIndex(t => t.id === over.id)
    const reordered = arrayMove(todos, oldIndex, newIndex)
    setTodos(reordered)
    await Promise.all(reordered.map((todo, idx) =>
      supabase.from('todos').update({ position: idx + 1 }).eq('id', todo.id)
    ))
  }

  const filtered = useMemo(() => todos.filter(todo => {
    const matchSearch = todo.title.toLowerCase().includes(search.toLowerCase())
    const matchStatus = filterStatus === 'all' ||
      (filterStatus === 'active' && !todo.completed) ||
      (filterStatus === 'completed' && todo.completed)
    const matchPriority = filterPriority === 'all' || todo.priority === filterPriority
    const matchTag = filterTag === 'all' || (todo.tags && todo.tags.includes(filterTag))
    return matchSearch && matchStatus && matchPriority && matchTag
  }), [todos, search, filterStatus, filterPriority, filterTag])

  const completedCount = todos.filter(t => t.completed).length
  const progress = todos.length > 0 ? Math.round((completedCount / todos.length) * 100) : 0

  return (
    <div className="app">
      <div className="bg-orbs">
        <div className="orb orb1" /><div className="orb orb2" /><div className="orb orb3" />
      </div>

      {/* ── Shared header (always visible) ── */}
      <div className={view === 'tasks' ? 'container' : 'container-wide'}>
        <Header
          darkMode={darkMode} setDarkMode={setDarkMode}
          search={search} setSearch={setSearch}
          onAdd={() => { setEditTodo(null); setShowModal(true) }}
          view={view} setView={setView}
        />
      </div>

      {/* ── Tasks view ── */}
      {view === 'tasks' && (
        <div className="container">
          <StatsBar total={todos.length} completed={completedCount} progress={progress} />
          <FilterBar
            filterStatus={filterStatus} setFilterStatus={setFilterStatus}
            filterPriority={filterPriority} setFilterPriority={setFilterPriority}
            filterTag={filterTag} setFilterTag={setFilterTag}
            tags={TAGS} onClearCompleted={clearCompleted} completedCount={completedCount}
          />
          <div className="todo-list-wrapper">
            {loading ? (
              <div className="empty-state"><div className="loader" /><p>Loading your tasks...</p></div>
            ) : filtered.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">✦</div>
                <p>{search || filterStatus !== 'all' ? 'No tasks match your filters' : 'No tasks yet — add your first one!'}</p>
              </div>
            ) : (
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={filtered.map(t => t.id)} strategy={verticalListSortingStrategy}>
                  <div className="todo-list">
                    {filtered.map(todo => (
                      <TodoItem key={todo.id} todo={todo}
                        onToggle={() => updateTodo(todo.id, { completed: !todo.completed })}
                        onEdit={() => { setEditTodo(todo); setShowModal(true) }}
                        onDelete={() => deleteTodo(todo.id)} />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            )}
          </div>
        </div>
      )}

      {/* ── Timeline view ── */}
      {view === 'timeline' && (
        <TimelineView todos={todos} onUpdateTodo={updateTodo} />
      )}

      {/* ── Heatmap view ── */}
      {view === 'heatmap' && (
        <HeatmapView />
      )}

      {/* ── Add / Edit modal ── */}
      {showModal && (
        <AddTodoModal
          todo={editTodo} tags={TAGS} priorities={PRIORITIES}
          onSave={(data) => {
            editTodo ? updateTodo(editTodo.id, data) : addTodo(data)
            setShowModal(false)
          }}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  )
}

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Check, Circle, Heart } from 'lucide-react';
import { todosApi } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Todos() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [newTodo, setNewTodo] = useState('');

  const { data: todos = [], isLoading } = useQuery({
    queryKey: ['todos'],
    queryFn: async () => {
      const res = await todosApi.getAll();
      return res.data || [];
    }
  });

  const createMutation = useMutation({
    mutationFn: (data) => todosApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['todos'] });
      setNewTodo('');
      setShowAdd(false);
    }
  });

  const completeMutation = useMutation({
    mutationFn: (id) => todosApi.complete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['todos'] });
    }
  });

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newTodo.trim()) return;
    createMutation.mutate({ title: newTodo });
  };

  const activeTodos = todos.filter(t => !t.completed);
  const completedTodos = todos.filter(t => t.completed);

  return (
    <div className="page-content animate-fade-in">
      <div className="flex justify-between items-center mb-lg">
        <h1>✅ To-Dos</h1>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
          <Plus size={18} />
          Add
        </button>
      </div>

      {isLoading ? (
        <div className="text-center text-muted">Loading...</div>
      ) : todos.length === 0 ? (
        <div className="text-center" style={{ marginTop: '3rem' }}>
          <Check size={64} className="text-muted" style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
          <h3 className="text-muted">All done!</h3>
          <p className="text-muted">Add a new task to get started</p>
        </div>
      ) : (
        <>
          {/* Active todos */}
          <div className="flex flex-col gap-sm mb-lg">
            <AnimatePresence>
              {activeTodos.map((todo) => (
                <TodoItem
                  key={todo.id}
                  todo={todo}
                  onComplete={() => completeMutation.mutate(todo.id)}
                  currentUserId={user?.id}
                />
              ))}
            </AnimatePresence>
          </div>

          {/* Completed todos */}
          {completedTodos.length > 0 && (
            <>
              <h3 className="text-muted mb-md" style={{ fontSize: '0.875rem' }}>
                Completed ({completedTodos.length})
              </h3>
              <div className="flex flex-col gap-sm">
                {completedTodos.map((todo) => (
                  <TodoItem
                    key={todo.id}
                    todo={todo}
                    onComplete={() => completeMutation.mutate(todo.id)}
                    currentUserId={user?.id}
                    completed
                  />
                ))}
              </div>
            </>
          )}
        </>
      )}

      {/* Add Todo Modal */}
      <AnimatePresence>
        {showAdd && (
          <motion.div
            className="flex items-center justify-center"
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.5)',
              backdropFilter: 'blur(4px)',
              zIndex: 1000,
              padding: '1rem'
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowAdd(false)}
          >
            <motion.form
              className="card w-full"
              style={{ maxWidth: '24rem' }}
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleAdd}
            >
              <h2 className="mb-md">Add To-Do</h2>
              <input
                type="text"
                className="input mb-md"
                placeholder="What needs to be done?"
                value={newTodo}
                onChange={(e) => setNewTodo(e.target.value)}
                autoFocus
              />
              <div className="flex gap-md">
                <button type="button" className="btn btn-secondary flex-1" onClick={() => setShowAdd(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary flex-1" disabled={createMutation.isPending}>
                  Add
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function TodoItem({ todo, onComplete, currentUserId, completed }) {
  const getPriorityHearts = (priority) => {
    return Array(priority).fill('♥').join('');
  };

  return (
    <motion.div
      className="card flex items-center gap-md"
      style={{
        padding: '0.75rem 1rem',
        opacity: completed ? 0.6 : 1
      }}
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: completed ? 0.6 : 1, y: 0 }}
      exit={{ opacity: 0, x: -100 }}
    >
      <button
        onClick={onComplete}
        style={{
          width: 24,
          height: 24,
          borderRadius: '50%',
          border: `2px solid ${completed ? 'var(--primary)' : 'var(--border)'}`,
          background: completed ? 'var(--primary)' : 'transparent',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          color: 'white',
          flexShrink: 0
        }}
      >
        {completed && <Check size={14} />}
      </button>
      
      <div className="flex-1">
        <span style={{ textDecoration: completed ? 'line-through' : 'none' }}>
          {todo.title}
        </span>
        {todo.priority > 1 && (
          <span className="text-primary" style={{ marginLeft: '0.5rem', fontSize: '0.75rem' }}>
            {getPriorityHearts(todo.priority)}
          </span>
        )}
      </div>

      {todo.assignedTo?.length > 0 && (
        <div className="flex" style={{ marginLeft: 'auto' }}>
          {todo.assignedTo.slice(0, 2).map((user, i) => (
            <div
              key={i}
              className="avatar"
              style={{
                width: 24,
                height: 24,
                fontSize: '0.7rem',
                marginLeft: i > 0 ? '-8px' : 0,
                border: '2px solid var(--bg-card)'
              }}
            >
              {user.avatar ? (
                <img src={user.avatar} alt="" style={{ width: '100%', height: '100%' }} />
              ) : (
                user.name?.[0]
              )}
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}

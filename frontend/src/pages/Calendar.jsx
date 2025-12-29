import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, ChevronLeft, ChevronRight, Bell, X, Calendar as CalendarIcon, Clock, Tag } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths, isToday, startOfWeek, endOfWeek } from 'date-fns';
import { eventsApi } from '../api/client';

const CATEGORIES = [
  { id: 'date', label: 'Date Night', color: '#ff4d6d', emoji: '🥂' },
  { id: 'anniversary', label: 'Anniversary', color: '#d64080', emoji: '💍' },
  { id: 'trip', label: 'Trip/Travel', color: '#4cc9f0', emoji: '✈️' },
  { id: 'movie', label: 'Movie Night', color: '#7209b7', emoji: '🎬' },
  { id: 'other', label: 'Other', color: '#4895ef', emoji: '✨' }
];

export default function Calendar() {
  const queryClient = useQueryClient();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showAddEvent, setShowAddEvent] = useState(false);

  const start = startOfMonth(currentMonth);
  const end = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(start);
  const calendarEnd = endOfWeek(end);

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['events', format(currentMonth, 'yyyy-MM')],
    queryFn: async () => {
      const res = await eventsApi.getAll({
        start: calendarStart.toISOString(),
        end: calendarEnd.toISOString()
      });
      return res.data || [];
    }
  });

  const createMutation = useMutation({
    mutationFn: (data) => eventsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      setShowAddEvent(false);
    }
  });

  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const getEventsForDay = (date) => {
    return events.filter(e => isSameDay(new Date(e.date), date));
  };

  const selectedEvents = selectedDate ? getEventsForDay(selectedDate) : [];

  return (
    <div className="page-content animate-fade-in">
      <div className="flex justify-between items-center mb-lg">
        <h1 style={{ fontFamily: 'var(--font-display)' }}>📅 Calendar</h1>
        <motion.button 
          className="btn btn-primary" 
          onClick={() => setShowAddEvent(true)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Plus size={18} />
          Add Event
        </motion.button>
      </div>

      {/* Month Navigation */}
      <div className="flex justify-between items-center mb-md">
        <button className="btn btn-ghost btn-icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
          <ChevronLeft size={20} />
        </button>
        <h2 style={{ fontSize: '1.4rem', fontFamily: 'var(--font-display)' }}>{format(currentMonth, 'MMMM yyyy')}</h2>
        <button className="btn btn-ghost btn-icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
          <ChevronRight size={20} />
        </button>
      </div>

      {/* Calendar Grid */}
      <div className="card mb-lg" style={{ padding: '1rem', background: 'var(--bg-card)', border: '1px solid var(--border-light)' }}>
        {/* Day headers */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            gap: '0.25rem',
            marginBottom: '0.5rem'
          }}
        >
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="text-center text-muted" style={{ fontSize: '0.75rem', fontWeight: 'bold', padding: '0.5rem', textTransform: 'uppercase' }}>
              {day}
            </div>
          ))}
        </div>

        {/* Days */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            gap: '0.25rem'
          }}
        >
          {days.map(day => {
            const dayEvents = getEventsForDay(day);
            const hasEvents = dayEvents.length > 0;
            const isSelected = selectedDate && isSameDay(day, selectedDate);
            const today = isToday(day);
            const isCurrentMonth = day.getMonth() === currentMonth.getMonth();

            return (
              <motion.button
                key={day.toString()}
                className="text-center"
                style={{
                  height: '3.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 'var(--radius-md)',
                  background: isSelected ? 'var(--primary)' : today ? 'var(--primary-soft)' : 'transparent',
                  color: isSelected ? 'white' : isCurrentMonth ? 'var(--text)' : 'var(--text-muted)',
                  border: 'none',
                  cursor: 'pointer',
                  position: 'relative',
                  opacity: isCurrentMonth ? 1 : 0.4
                }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedDate(day)}
              >
                <span style={{ fontSize: '1rem', fontWeight: today ? 'bold' : 'normal' }}>{format(day, 'd')}</span>
                <div className="flex gap-xs mt-xs" style={{ height: 4 }}>
                  {dayEvents.slice(0, 3).map((e, i) => (
                    <span
                      key={e.id || i}
                      style={{
                        width: 4,
                        height: 4,
                        borderRadius: '50%',
                        background: isSelected ? 'white' : (CATEGORIES.find(c => c.id === e.category)?.color || 'var(--primary)')
                      }}
                    />
                  ))}
                  {dayEvents.length > 3 && (
                    <span style={{ fontSize: '0.6rem', lineHeight: '4px' }}>+</span>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Selected Date Events */}
      <AnimatePresence mode="wait">
        <motion.div 
          key={selectedDate?.toString()}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="mb-lg"
        >
          <div className="flex items-center gap-sm mb-md">
            <div style={{ width: 4, height: 24, background: 'var(--primary)', borderRadius: 2 }}></div>
            <h3 style={{ fontSize: '1.2rem', margin: 0 }}>
              {format(selectedDate, 'EEEE, MMMM do')}
            </h3>
          </div>
          
          {selectedEvents.length === 0 ? (
            <div className="card text-center p-lg" style={{ background: 'transparent', border: '2px dashed var(--border-light)' }}>
              <p className="text-muted" style={{ margin: 0 }}>No plans for today yet 💕</p>
            </div>
          ) : (
            <div className="flex flex-col gap-md">
              {selectedEvents.map(event => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Add Event Modal */}
      <AnimatePresence>
        {showAddEvent && (
          <AddEventModal
            selectedDate={selectedDate}
            onClose={() => setShowAddEvent(false)}
            onSave={(data) => createMutation.mutate(data)}
            loading={createMutation.isPending}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function EventCard({ event }) {
  const category = CATEGORIES.find(c => c.id === event.category) || CATEGORIES[4];
  
  return (
    <motion.div 
      className="card" 
      style={{ 
        padding: '1rem',
        borderLeft: `4px solid ${category.color}`,
        background: 'var(--bg-card)'
      }}
      whileHover={{ x: 4 }}
    >
      <div className="flex items-center gap-md">
        <div 
          style={{ 
            fontSize: '1.5rem', 
            width: '3rem', 
            height: '3rem', 
            background: `${category.color}20`, 
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          {event.emoji || category.emoji}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-sm mb-xs">
            <h4 style={{ margin: 0, fontSize: '1.1rem' }}>{event.title}</h4>
            {event.remindAt && <Bell size={14} className="text-primary" fill="currentColor" />}
          </div>
          <div className="flex items-center gap-md text-muted" style={{ fontSize: '0.85rem' }}>
            <span className="flex items-center gap-xs">
              <Clock size={14} />
              {format(new Date(event.date), 'h:mm a')}
            </span>
            <span className="flex items-center gap-xs">
              <Tag size={14} />
              {category.label}
            </span>
          </div>
          {event.description && (
            <p className="text-muted mt-sm" style={{ margin: 0, fontSize: '0.9rem' }}>
              {event.description}
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function AddEventModal({ selectedDate, onClose, onSave, loading }) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(selectedDate ? format(selectedDate, 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'));
  const [time, setTime] = useState('19:00');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('date');
  const [reminder, setReminder] = useState(true);

  const handleSubmit = (e) => {
    e.preventDefault();
    const eventDate = new Date(`${date}T${time}`);
    onSave({
      title,
      date: eventDate.toISOString(),
      description,
      category,
      emoji: CATEGORIES.find(c => c.id === category)?.emoji,
      remindAt: reminder ? new Date(eventDate.getTime() - 60 * 60 * 1000).toISOString() : null
    });
  };

  return (
    <motion.div
      className="flex items-center justify-center"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.7)',
        backdropFilter: 'blur(8px)',
        zIndex: 1000,
        padding: '1rem'
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.form
        className="card w-full"
        style={{ maxWidth: '28rem', padding: '2rem' }}
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="flex justify-between items-center mb-lg">
          <h2 style={{ margin: 0, fontSize: '1.5rem' }}>📅 New Plan</h2>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="mb-md">
          <label className="text-muted mb-xs block" style={{ fontSize: '0.85rem' }}>What are we doing?</label>
          <input
            type="text"
            className="input"
            placeholder="E.g. Romantic Dinner, Movie Night..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            autoFocus
          />
        </div>

        <div className="flex gap-md mb-md">
          <div style={{ flex: 1 }}>
            <label className="text-muted mb-xs block" style={{ fontSize: '0.85rem' }}>When?</label>
            <div style={{ position: 'relative' }}>
              <CalendarIcon size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }} />
              <input
                type="date"
                className="input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                style={{ paddingLeft: '2.5rem' }}
              />
            </div>
          </div>
          <div style={{ width: '100px' }}>
            <label className="text-muted mb-xs block" style={{ fontSize: '0.85rem' }}>Time</label>
            <div style={{ position: 'relative' }}>
              <Clock size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }} />
              <input
                type="time"
                className="input"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                required
                style={{ paddingLeft: '2.5rem' }}
              />
            </div>
          </div>
        </div>

        <div className="mb-md">
          <label className="text-muted mb-xs block" style={{ fontSize: '0.85rem' }}>Category</label>
          <div className="flex gap-sm" style={{ flexWrap: 'wrap' }}>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`btn ${category === cat.id ? 'active' : ''}`}
                style={{ 
                  padding: '0.5rem 0.75rem', 
                  fontSize: '0.9rem',
                  background: category === cat.id ? cat.color : 'var(--bg-card)',
                  color: category === cat.id ? 'white' : 'var(--text)',
                  border: `1px solid ${category === cat.id ? cat.color : 'var(--border-light)'}`,
                  borderRadius: 'var(--radius-md)'
                }}
                onClick={() => setCategory(cat.id)}
              >
                {cat.emoji} {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-lg">
          <label className="text-muted mb-xs block" style={{ fontSize: '0.85rem' }}>Notes</label>
          <textarea
            className="input"
            placeholder="Any special details?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
          />
        </div>

        <label className="flex items-center gap-sm mb-xl" style={{ cursor: 'pointer', userSelect: 'none' }}>
          <input
            type="checkbox"
            checked={reminder}
            onChange={(e) => setReminder(e.target.checked)}
            style={{ width: 18, height: 18, accentColor: 'var(--primary)' }}
          />
          <Bell size={16} className={reminder ? 'text-primary' : 'text-muted'} />
          <span style={{ fontSize: '0.95rem' }}>Send us a reminder 1 hour before</span>
        </label>

        <div className="flex gap-md">
          <button type="submit" className="btn btn-primary w-full" disabled={loading} style={{ height: '3.5rem', fontSize: '1.1rem' }}>
            {loading ? (
              <div className="spinner" style={{ width: 20, height: 20, borderTopColor: 'white' }}></div>
            ) : (
              'Save Plan 💕'
            )}
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
}

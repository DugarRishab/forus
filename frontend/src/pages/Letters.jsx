import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Mail, Heart, Send, X } from 'lucide-react';
import { format } from 'date-fns';
import { lettersApi } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Letters() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showCompose, setShowCompose] = useState(false);
  const [selectedLetter, setSelectedLetter] = useState(null);

  const { data: letters = [], isLoading } = useQuery({
    queryKey: ['letters'],
    queryFn: async () => {
      const res = await lettersApi.getAll();
      return res.data || [];
    }
  });

  const createMutation = useMutation({
    mutationFn: (data) => lettersApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['letters'] });
      // Animation handled in ComposeModal
    }
  });

  const receivedLetters = letters.filter(l => !l.isMine);
  const sentLetters = letters.filter(l => l.isMine);

  return (
    <div className="page-content animate-fade-in">
      <div className="flex justify-between items-center mb-lg">
        <h1 style={{ fontFamily: 'var(--font-display)' }}>💌 Letters</h1>
        <motion.button 
          className="btn btn-primary" 
          onClick={() => setShowCompose(true)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Plus size={18} />
          Write
        </motion.button>
      </div>

      {isLoading ? (
        <div className="text-center text-muted p-lg">
          <div className="spinner" style={{ margin: '0 auto' }}></div>
          <p className="mt-md">Unfolding letters...</p>
        </div>
      ) : letters.length === 0 ? (
        <motion.div 
          className="text-center" 
          style={{ marginTop: '3rem' }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Mail size={64} className="text-muted" style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
          <h3 className="text-muted">No letters yet</h3>
          <p className="text-muted">Write your first love letter!</p>
        </motion.div>
      ) : (
        <div className="flex flex-col gap-xl">
          {receivedLetters.length > 0 && (
            <section>
              <h3 className="text-muted mb-md" style={{ fontSize: '0.875rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                Received
              </h3>
              <div className="flex flex-col gap-md">
                {receivedLetters.map((letter) => (
                  <LetterCard
                    key={letter.id}
                    letter={letter}
                    onClick={() => setSelectedLetter(letter)}
                  />
                ))}
              </div>
            </section>
          )}
          
          {sentLetters.length > 0 && (
            <section>
              <h3 className="text-muted mb-md" style={{ fontSize: '0.875rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                Sent
              </h3>
              <div className="flex flex-col gap-md">
                {sentLetters.map((letter) => (
                  <LetterCard
                    key={letter.id}
                    letter={letter}
                    isSent
                    onClick={() => setSelectedLetter(letter)}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Compose Modal */}
      <AnimatePresence>
        {showCompose && (
          <ComposeModal
            onClose={() => setShowCompose(false)}
            onSend={(data) => createMutation.mutate(data)}
            loading={createMutation.isPending}
            isSuccess={createMutation.isSuccess}
          />
        )}
      </AnimatePresence>

      {/* View Letter Modal */}
      <AnimatePresence>
        {selectedLetter && (
          <LetterModal
            letter={selectedLetter}
            onClose={() => setSelectedLetter(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function LetterCard({ letter, isSent, onClick }) {
  return (
    <motion.div
      className="card"
      style={{
        background: 'linear-gradient(135deg, var(--bg-card), var(--primary-soft))',
        cursor: 'pointer',
        border: '1px solid var(--border-light)'
      }}
      whileHover={{ y: -4, boxShadow: 'var(--shadow-lg)', borderColor: 'var(--primary)' }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
    >
      <div className="flex justify-between items-start mb-sm">
        <span className="text-handwritten" style={{ fontSize: '1.4rem', color: 'var(--primary)' }}>
          {letter.title || 'Untitled'}
        </span>
        {!letter.isRead && !isSent && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            style={{
              background: 'var(--primary)',
              color: 'white',
              padding: '0.2rem 0.6rem',
              borderRadius: 'var(--radius-full)',
              fontSize: '0.65rem',
              fontWeight: 'bold',
              boxShadow: 'var(--shadow-glow)'
            }}
          >
            NEW
          </motion.span>
        )}
      </div>
      <p className="text-muted" style={{ fontSize: '0.9rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
        {letter.content}
      </p>
      <div className="flex justify-between items-center mt-md">
        <span className="text-muted" style={{ fontSize: '0.75rem' }}>
          {format(new Date(letter.createdAt), 'MMM d, yyyy')}
        </span>
        <span style={{ fontSize: '1.5rem' }}>
          {getMoodEmoji(letter.mood)}
        </span>
      </div>
    </motion.div>
  );
}

function ComposeModal({ onClose, onSend, loading, isSuccess }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState('love');
  const [isFlying, setIsFlying] = useState(false);

  const moods = [
    { id: 'love', emoji: '❤️', label: 'Love' },
    { id: 'grateful', emoji: '🙏', label: 'Grateful' },
    { id: 'missing', emoji: '🥺', label: 'Missing' },
    { id: 'excited', emoji: '🎉', label: 'Excited' },
    { id: 'thoughtful', emoji: '💭', label: 'Thoughtful' },
    { id: 'playful', emoji: '😘', label: 'Playful' }
  ];

  useEffect(() => {
    if (isSuccess) {
      setIsFlying(true);
      const timer = setTimeout(() => {
        onClose();
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [isSuccess, onClose]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!content.trim() || loading) return;
    onSend({ title, content, mood });
  };

  const charCount = content.length;

  return (
    <motion.div
      className="flex items-center justify-center"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.6)',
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
        className={`card w-full ${isFlying ? 'animate-fly-away' : ''}`}
        style={{ 
          maxWidth: '32rem', 
          maxHeight: '90vh', 
          overflow: 'auto',
          padding: '2rem',
          background: 'var(--bg-card)',
          boxShadow: 'var(--shadow-lg)',
          border: '1px solid var(--border-light)'
        }}
        initial={{ y: 20, opacity: 0, scale: 0.95 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="flex justify-between items-center mb-lg pb-md" style={{ borderBottom: '1px solid var(--border-light)' }}>
          <h2 style={{ margin: 0, fontSize: '1.5rem', fontFamily: 'var(--font-display)' }}>Write a Letter</h2>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="mb-md">
          <label className="text-muted mb-xs block" style={{ fontSize: '0.85rem', fontWeight: 500 }}>Title</label>
          <input
            type="text"
            className="input"
            placeholder="Give your letter a title..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ 
              fontSize: '1.1rem',
              fontWeight: 500
            }}
          />
        </div>

        <div className="mb-lg" style={{ position: 'relative' }}>
          <label className="text-muted mb-xs block" style={{ fontSize: '0.85rem', fontWeight: 500 }}>Message</label>
          <textarea
            className="input"
            placeholder="Write your heart out..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={12}
            required
            style={{ 
              resize: 'none', 
              fontSize: '1rem', 
              lineHeight: 1.6,
              minHeight: '200px'
            }}
          />
          <div className="text-right text-muted mt-xs" style={{ fontSize: '0.8rem' }}>
            {charCount} characters
          </div>
        </div>

        <div className="mb-xl">
          <label className="text-muted mb-sm block" style={{ fontSize: '0.85rem', fontWeight: 500 }}>
            How are you feeling?
          </label>
          <div className="flex gap-sm" style={{ flexWrap: 'wrap' }}>
            {moods.map((m) => (
              <motion.button
                key={m.id}
                type="button"
                className={`btn ${mood === m.id ? 'btn-primary' : 'btn-secondary'}`}
                style={{ 
                  padding: '0.5rem 0.75rem',
                  fontSize: '0.9rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  border: mood === m.id ? 'none' : '1px solid var(--border)'
                }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setMood(m.id)}
              >
                <span style={{ fontSize: '1.2rem' }}>{m.emoji}</span>
                <span>{m.label}</span>
              </motion.button>
            ))}
          </div>
        </div>

        <div className="flex gap-md pt-md" style={{ borderTop: '1px solid var(--border-light)' }}>
          <button type="button" className="btn btn-ghost flex-1" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary flex-1" disabled={loading || !content.trim() || isFlying}>
            {loading ? (
              <div className="spinner" style={{ width: 20, height: 20, borderTopColor: 'white' }}></div>
            ) : (
              <>
                <Send size={18} />
                Send Letter
              </>
            )}
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
}

function LetterModal({ letter, onClose }) {
  return (
    <motion.div
      className="flex items-center justify-center"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.8)',
        backdropFilter: 'blur(10px)',
        zIndex: 1000,
        padding: '1rem'
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="card paper-texture w-full"
        style={{
          maxWidth: '32rem',
          maxHeight: '85vh',
          overflow: 'auto',
          padding: '3rem 2rem',
          boxShadow: '0 30px 60px rgba(0,0,0,0.5)',
          position: 'relative'
        }}
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <button 
          className="btn btn-ghost btn-icon" 
          style={{ position: 'absolute', top: '1rem', right: '1rem' }}
          onClick={onClose}
        >
          <X size={20} />
        </button>

        <div className="text-center mb-xl">
          <motion.span 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', damping: 12 }}
            style={{ fontSize: '3rem', display: 'block', marginBottom: '1rem' }}
          >
            {getMoodEmoji(letter.mood)}
          </motion.span>
          <h2 className="text-handwritten" style={{ fontSize: '2.2rem', margin: '0 0 0.5rem' }}>
            {letter.title || 'A Letter for You'}
          </h2>
          <p className="text-muted text-handwritten" style={{ fontSize: '1rem', opacity: 0.7 }}>
            {format(new Date(letter.createdAt), 'MMMM do, yyyy')}
          </p>
        </div>

        <div
          className="text-handwritten"
          style={{ fontSize: '1.4rem', lineHeight: 2, whiteSpace: 'pre-wrap', marginBottom: '3rem' }}
        >
          {letter.content}
        </div>

        <div className="text-right text-handwritten" style={{ fontSize: '1.5rem' }}>
          With all my love,<br />
          <span style={{ color: 'var(--primary)' }}>{letter.from?.name || 'Your love'}</span> 💕
        </div>

        <motion.button 
          className="btn btn-primary w-full mt-2xl" 
          onClick={onClose}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          Fold & Save
        </motion.button>
      </motion.div>
    </motion.div>
  );
}

function getMoodEmoji(mood) {
  const emojis = {
    love: '❤️',
    grateful: '🙏',
    missing: '🥺',
    excited: '🎉',
    thoughtful: '💭',
    playful: '😘'
  };
  return emojis[mood] || '💌';
}

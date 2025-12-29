import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Camera, X, Heart, Trash2, CheckCircle, AlertCircle } from 'lucide-react';
import { storiesApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatDistanceToNow } from 'date-fns';

export default function Stories() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);
  const [selectedStory, setSelectedStory] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const { data: stories = [], isLoading } = useQuery({
    queryKey: ['stories'],
    queryFn: async () => {
      const res = await storiesApi.getAll();
      return res.data || [];
    }
  });

  const createMutation = useMutation({
    mutationFn: async (file) => {
      // Create FormData and POST directly to /stories endpoint
      const formData = new FormData();
      formData.append('file', file);
      formData.append('mediaType', file.type.startsWith('video') ? 'video' : 'image');
      formData.append('caption', '');
      formData.append('duration', '5');
      
      // Use fetch directly since storiesApi.create expects JSON
      const response = await fetch('/api/v1/stories', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });
      
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to create story');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stories'] });
      setFeedback({ type: 'success', text: 'Story posted!' });
      setTimeout(() => setFeedback(null), 3000);
    },
    onError: (error) => {
      setFeedback({ type: 'error', text: error.message || 'Failed to post story' });
      setTimeout(() => setFeedback(null), 3000);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => storiesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stories'] });
      setSelectedStory(null);
      setFeedback({ type: 'success', text: 'Story deleted!' });
      setTimeout(() => setFeedback(null), 3000);
    }
  });

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      createMutation.mutate(file);
    }
  };

  return (
    <div className="page-content animate-fade-in pb-24">
      <div className="flex justify-between items-center mb-lg">
        <h1 style={{ fontFamily: 'var(--font-display)' }}>📖 Stories</h1>
        <button 
          className="btn btn-primary"
          onClick={() => fileInputRef.current?.click()}
          disabled={createMutation.isPending}
        >
          {createMutation.isPending ? (
            <div className="spinner w-4 h-4 border-2" />
          ) : (
            <>
              <Plus size={18} />
              Add
            </>
          )}
        </button>
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          accept="image/*,video/*" 
          onChange={handleFileSelect}
        />
      </div>

      {/* Feedback Toast */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 ${
              feedback.type === 'success' ? 'bg-success text-white' : 'bg-error text-white'
            }`}
          >
            {feedback.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
            <span className="font-medium text-sm">{feedback.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {isLoading ? (
        <div className="text-center text-muted p-lg">
          <div className="spinner" style={{ margin: '0 auto' }}></div>
          <p className="mt-md">Loading stories...</p>
        </div>
      ) : stories.length === 0 ? (
        <div className="text-center" style={{ marginTop: '3rem' }}>
          <Camera size={64} className="text-muted" style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
          <h3 className="text-muted">No stories yet</h3>
          <p className="text-muted">Share moments that disappear in 24 hours!</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {stories.map((story) => (
            <motion.div
              key={story.id}
              className="card relative overflow-hidden cursor-pointer group"
              style={{ aspectRatio: '9/16', padding: 0 }}
              whileHover={{ scale: 1.02 }}
              onClick={() => setSelectedStory(story)}
            >
              {story.type === 'video' ? (
                <video src={story.mediaUrl} className="w-full h-full object-cover" />
              ) : (
                <img src={story.mediaUrl} alt="" className="w-full h-full object-cover" />
              )}
              
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3">
                <div className="flex items-center gap-2 text-white text-sm">
                  <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs">
                    {story.user?.name?.[0]}
                  </div>
                  <span>{formatDistanceToNow(new Date(story.createdAt), { addSuffix: true })}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Story Viewer */}
      <AnimatePresence>
        {selectedStory && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black flex items-center justify-center"
            onClick={() => setSelectedStory(null)}
          >
            <button 
              className="absolute top-4 right-4 text-white/80 hover:text-white z-50"
              onClick={() => setSelectedStory(null)}
            >
              <X size={32} />
            </button>

            {selectedStory.user?.id === user?.id && (
              <button 
                className="absolute top-4 left-4 text-white/80 hover:text-error z-50"
                onClick={(e) => {
                  e.stopPropagation();
                  if(confirm('Delete this story?')) deleteMutation.mutate(selectedStory.id);
                }}
              >
                <Trash2 size={24} />
              </button>
            )}

            <div className="relative w-full max-w-md aspect-[9/16] bg-black">
              {selectedStory.type === 'video' ? (
                <video 
                  src={selectedStory.mediaUrl} 
                  className="w-full h-full object-contain" 
                  autoPlay 
                  controls 
                />
              ) : (
                <img 
                  src={selectedStory.mediaUrl} 
                  alt="" 
                  className="w-full h-full object-contain" 
                />
              )}
              
              <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/50 to-transparent">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white font-bold border border-white/30">
                    {selectedStory.user?.name?.[0]}
                  </div>
                  <div className="text-white">
                    <p className="font-medium text-sm">{selectedStory.user?.name}</p>
                    <p className="text-xs opacity-70">{formatDistanceToNow(new Date(selectedStory.createdAt), { addSuffix: true })}</p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

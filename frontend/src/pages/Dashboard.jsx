import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import { MessageCircle, Calendar, Image, Heart, Clock, ChevronRight, Camera, Sparkles, Plus, CheckCircle, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { eventsApi, lettersApi, uploadsApi, storiesApi } from '../api/client';

export default function Dashboard() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const storyInputRef = useRef(null);
  const [storyFeedback, setStoryFeedback] = useState(null);
  
  const { data: events = [] } = useQuery({
    queryKey: ['upcoming-events'],
    queryFn: async () => {
      const now = new Date();
      const twoWeeksFromNow = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
      const res = await eventsApi.getAll({
        start: now.toISOString(),
        end: twoWeeksFromNow.toISOString(),
        limit: 5
      });
      return res.data || [];
    }
  });

  const { data: letters = [] } = useQuery({
    queryKey: ['recent-letters'],
    queryFn: async () => {
      const res = await lettersApi.getAll();
      return res.data?.slice(0, 5) || [];
    }
  });

  const { data: photos = [] } = useQuery({
    queryKey: ['dashboard-photos'],
    queryFn: async () => {
      const res = await uploadsApi.getAll({ type: 'image', limit: 5 });
      return res.data?.data || [];
    }
  });

  const { data: stories = [] } = useQuery({
    queryKey: ['dashboard-stories'],
    queryFn: async () => {
      const res = await storiesApi.getAll();
      return res.data || [];
    }
  });

  // Story upload mutation
  const storyMutation = useMutation({
    mutationFn: async (file) => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('mediaType', file.type.startsWith('video') ? 'video' : 'image');
      formData.append('caption', '');
      formData.append('duration', '5');
      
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
      queryClient.invalidateQueries({ queryKey: ['dashboard-stories'] });
      setStoryFeedback({ type: 'success', text: 'Story posted!' });
      setTimeout(() => setStoryFeedback(null), 3000);
    },
    onError: (error) => {
      setStoryFeedback({ type: 'error', text: error.message || 'Failed to post' });
      setTimeout(() => setStoryFeedback(null), 3000);
    }
  });

  const handleStoryUpload = (e) => {
    const file = e.target.files[0];
    if (file) storyMutation.mutate(file);
  };

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <div className="page-content animate-fade-in space-y-10">
      {/* Feedback Toast */}
      <AnimatePresence>
        {storyFeedback && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 ${
              storyFeedback.type === 'success' ? 'bg-success text-white' : 'bg-error text-white'
            }`}
          >
            {storyFeedback.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
            <span className="font-medium text-sm">{storyFeedback.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/20 via-secondary/10 to-accent/5 p-8 border border-white/5 shadow-lg">
        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-primary/20 rounded-full blur-2xl" />
        <div className="absolute bottom-0 left-0 -mb-4 -ml-4 w-32 h-32 bg-secondary/20 rounded-full blur-3xl" />
        
        <div className="relative z-10">
          <h1 className="text-4xl font-display mb-2 bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary drop-shadow-sm">
            {greeting()}, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-text-muted flex items-center gap-2 font-medium">
            <Heart size={16} className="text-primary fill-primary animate-pulse" />
            Connected with <span className="text-text font-semibold">{user?.partner?.name || 'your love'}</span>
          </p>
        </div>
      </header>

      {/* Stories Preview */}
      <section>
        <div className="flex justify-between items-center mb-4 px-1">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Sparkles size={20} className="text-accent" />
            Stories
          </h2>
          <Link to="/stories" className="text-primary text-sm font-medium flex items-center hover:underline">
            View All <ChevronRight size={16} />
          </Link>
        </div>
        <div className="flex gap-4 overflow-x-auto pb-4 -mx-4 px-4 no-scrollbar">
          {/* Add Story Button */}
          <div className="flex-shrink-0">
            <button
              onClick={() => storyInputRef.current?.click()}
              disabled={storyMutation.isPending}
              className="w-20 h-20 rounded-full border-2 border-dashed border-primary/50 flex items-center justify-center bg-bg-card hover:bg-bg-elevated transition-colors"
            >
              {storyMutation.isPending ? (
                <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
              ) : (
                <Plus size={28} className="text-primary" />
              )}
            </button>
            <p className="text-xs text-center mt-2 font-medium truncate w-20 text-text-muted">Add Story</p>
            <input
              type="file"
              ref={storyInputRef}
              className="hidden"
              accept="image/*,video/*"
              onChange={handleStoryUpload}
            />
          </div>
          
          {/* Existing Stories */}
          {stories.map((story) => (
            <Link key={story.id} to="/stories" className="flex-shrink-0 group">
              <div className="w-20 h-20 rounded-full p-[3px] bg-gradient-to-tr from-primary via-accent to-secondary group-hover:scale-105 transition-transform">
                <img 
                  src={story.mediaUrl} 
                  alt="" 
                  className="w-full h-full rounded-full object-cover border-2 border-bg"
                />
              </div>
              <p className="text-xs text-center mt-2 font-medium truncate w-20">{story.user?.name}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Memories / Featured */}
      <section>
        <div className="flex justify-between items-center mb-4 px-1">
          <h2 className="text-xl font-bold">Memories</h2>
          <Link to="/memories" className="text-primary text-sm font-medium flex items-center hover:underline">
            View All <ChevronRight size={16} />
          </Link>
        </div>
        
        {photos.length === 0 ? (
          <div className="bg-bg-card rounded-2xl p-8 text-center border-2 border-dashed border-border-light hover:border-primary/50 transition-colors">
            <div className="w-16 h-16 bg-bg-elevated rounded-full flex items-center justify-center mx-auto mb-4">
              <Image size={32} className="text-text-muted" />
            </div>
            <h3 className="font-medium text-lg mb-1">No photos yet</h3>
            <p className="text-text-muted text-sm">Upload your first memory together!</p>
          </div>
        ) : (
          <div className="overflow-x-auto flex gap-4 pb-4 -mx-4 px-4 no-scrollbar">
            {photos.map((photo) => (
              <motion.div 
                key={photo.id}
                className="min-w-[220px] h-[300px] rounded-3xl bg-bg-card border border-border-light relative overflow-hidden shadow-md group"
                whileHover={{ y: -5 }}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent z-10 opacity-80" />
                <img 
                  src={photo.thumbnailUrl || photo.url} 
                  alt="Memory" 
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute bottom-5 left-5 z-20 text-white">
                  <p className="font-display text-xl mb-1">Memory</p>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold bg-primary/80 backdrop-blur-md px-2 py-1 rounded-full">
                      {photo.uploadedBy?.name || 'You'}
                    </span>
                    <span className="text-xs font-medium opacity-90 bg-white/20 backdrop-blur-md px-2 py-1 rounded-full">
                      {format(new Date(photo.createdAt), 'MMM d')}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Quick Actions */}
      <section className="grid grid-cols-2 gap-4">
        <Link to="/chat" className="group bg-bg-card p-5 rounded-2xl border border-border-light shadow-sm hover:shadow-md hover:border-primary/30 transition-all">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-3 group-hover:scale-110 transition-transform">
            <MessageCircle size={24} />
          </div>
          <h3 className="font-bold text-lg">Chat</h3>
          <p className="text-sm text-text-muted group-hover:text-primary transition-colors">Send a message</p>
        </Link>
        <Link to="/calendar" className="group bg-bg-card p-5 rounded-2xl border border-border-light shadow-sm hover:shadow-md hover:border-secondary/30 transition-all">
          <div className="w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center text-secondary mb-3 group-hover:scale-110 transition-transform">
            <Calendar size={24} />
          </div>
          <h3 className="font-bold text-lg">Plan</h3>
          <p className="text-sm text-text-muted group-hover:text-secondary transition-colors">Add event</p>
        </Link>
      </section>

      {/* Upcoming Events */}
      <section>
        <div className="flex justify-between items-center mb-4 px-1">
          <h2 className="text-xl font-bold">Upcoming</h2>
          <Link to="/calendar" className="text-primary text-sm font-medium flex items-center hover:underline">
            Calendar <ChevronRight size={16} />
          </Link>
        </div>
        
        {events.length === 0 ? (
          <div className="bg-bg-card rounded-2xl p-8 text-center border border-border-light">
            <p className="text-text-muted">No upcoming plans. Time for a date night? 😉</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {events.map(event => (
              <div key={event.id} className="bg-bg-card p-4 rounded-2xl border border-border-light shadow-sm flex items-center gap-5 hover:bg-bg-elevated transition-colors">
                <div className="w-14 h-14 rounded-2xl bg-bg-elevated flex flex-col items-center justify-center text-accent font-bold leading-none border border-border-light shadow-inner">
                  <span className="text-[10px] uppercase tracking-wider">{format(new Date(event.date), 'MMM')}</span>
                  <span className="text-xl">{format(new Date(event.date), 'd')}</span>
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-lg leading-tight mb-1">{event.title}</h3>
                  <p className="text-xs text-text-muted flex items-center gap-1.5 font-medium">
                    <Clock size={14} />
                    {format(new Date(event.date), 'h:mm a')}
                  </p>
                </div>
                <span className="text-3xl filter drop-shadow-md">{event.emoji}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Letters */}
      <section>
        <div className="flex justify-between items-center mb-4 px-1">
          <h2 className="text-xl font-bold">Recent Letters</h2>
          <Link to="/letters" className="text-primary text-sm font-medium flex items-center hover:underline">
            All Letters <ChevronRight size={16} />
          </Link>
        </div>
        
        <div className="flex flex-col gap-4">
          {letters.slice(0, 2).map(letter => (
            <Link key={letter.id} to="/letters" className="group relative bg-bg-card p-6 rounded-2xl border border-border-light shadow-sm hover:shadow-md transition-all overflow-hidden">
              <div className="absolute top-0 right-0 w-20 h-20 bg-primary/5 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-150" />
              
              <div className="relative z-10">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="font-display text-xl text-primary group-hover:text-primary-hover transition-colors">{letter.title}</h3>
                  <span className="text-xs font-medium bg-bg-elevated px-2 py-1 rounded-lg text-text-muted">
                    {format(new Date(letter.createdAt), 'MMM d')}
                  </span>
                </div>
                <p className="text-sm text-text-secondary line-clamp-2 leading-relaxed">{letter.content}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

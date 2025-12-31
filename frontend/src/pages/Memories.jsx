import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Image, Plus, X, Upload, CheckCircle, AlertCircle } from 'lucide-react';
import { uploadsApi } from '../api/client';

export default function Memories() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const { data: photos = [], isLoading } = useQuery({
    queryKey: ['memories'],
    queryFn: async () => {
      const res = await uploadsApi.getAll({ type: 'image' });
      return res.data?.data || [];
    }
  });

  const uploadMutation = useMutation({
    mutationFn: async (file) => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'memories');
      const res = await uploadsApi.upload(formData);
      if (!res.data?.success || !res.data?.data?.length) {
        throw new Error(res.data?.error || 'Upload failed');
      }
      return res.data.data[0];
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['memories'] });
      setFeedback({ type: 'success', text: 'Photo uploaded!' });
      setTimeout(() => setFeedback(null), 3000);
    },
    onError: (error) => {
      setFeedback({ type: 'error', text: error.message || 'Upload failed' });
      setTimeout(() => setFeedback(null), 3000);
    }
  });

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      uploadMutation.mutate(file);
    }
  };

  return (
    <div className="page-content animate-fade-in pb-24">
      <div className="flex justify-between items-center mb-lg">
        <h1 style={{ fontFamily: 'var(--font-display)' }}>📸 Memories</h1>
        <button 
          className="btn btn-primary"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadMutation.isPending}
        >
          {uploadMutation.isPending ? (
            <div className="spinner w-4 h-4 border-2" />
          ) : (
            <>
              <Plus size={18} />
              Add Photo
            </>
          )}
        </button>
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          accept="image/*" 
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
          <p className="mt-md">Loading memories...</p>
        </div>
      ) : photos.length === 0 ? (
        <div className="text-center" style={{ marginTop: '3rem' }}>
          <Image size={64} className="text-muted" style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
          <h3 className="text-muted">No photos yet</h3>
          <p className="text-muted">Start capturing your moments together!</p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
            gap: '0.5rem'
          }}
        >
          {photos.map((photo, idx) => (
            <motion.div
              key={photo.id || idx}
              className="card"
              style={{
                aspectRatio: '1',
                padding: 0,
                overflow: 'hidden',
                cursor: 'pointer',
                position: 'relative'
              }}
              whileHover={{ scale: 1.02 }}
              onClick={() => setSelectedImage(photo)}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.05 }}
            >
              <img
                src={photo.thumbnailUrl || photo.url}
                alt=""
                loading="lazy"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </motion.div>
          ))}
        </div>
      )}

      {/* Lightbox */}
      <AnimatePresence>
        {selectedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
            onClick={() => setSelectedImage(null)}
          >
            <button 
              className="absolute top-4 right-4 text-white/80 hover:text-white"
              onClick={() => setSelectedImage(null)}
            >
              <X size={32} />
            </button>
            <motion.img
              src={selectedImage.url}
              alt=""
              className="max-w-full max-h-full rounded-lg shadow-2xl"
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

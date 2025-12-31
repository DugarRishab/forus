import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Mail, Calendar, Image, Heart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function FAB() {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  const actions = [
    { icon: Mail, label: 'Letter', color: 'bg-[#ff4d6d]', onClick: () => navigate('/letters') },
    { icon: Calendar, label: 'Event', color: 'bg-[#4cc9f0]', onClick: () => navigate('/calendar') },
    { icon: Image, label: 'Photo', color: 'bg-[#7209b7]', onClick: () => navigate('/memories') },
    { icon: Heart, label: 'Story', color: 'bg-[#f72585]', onClick: () => navigate('/stories') },
  ];

  return (
    <div className="fixed bottom-24 right-6 z-50 flex flex-col items-end pointer-events-none">
      <AnimatePresence>
        {isOpen && (
          <div className="flex flex-col gap-4 mb-4 pointer-events-auto items-end">
            {actions.map((action, index) => (
              <motion.div
                key={action.label}
                initial={{ opacity: 0, y: 20, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.8 }}
                transition={{ delay: index * 0.05, type: 'spring', stiffness: 300, damping: 20 }}
                className="flex items-center gap-3 group"
              >
                <span className="bg-bg-card px-3 py-1.5 rounded-xl text-sm font-medium shadow-lg border border-border-light text-text opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                  {action.label}
                </span>
                <button
                  onClick={() => {
                    action.onClick();
                    setIsOpen(false);
                  }}
                  className={`${action.color} w-12 h-12 rounded-full flex items-center justify-center text-white shadow-lg hover:brightness-110 active:scale-95 transition-all`}
                >
                  <action.icon size={20} />
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>

      <div className="pointer-events-auto relative">
        <motion.button
          className="w-16 h-16 rounded-full bg-gradient-to-tr from-primary to-secondary text-white flex items-center justify-center shadow-xl hover:shadow-2xl hover:-translate-y-1 active:scale-95 transition-all"
          onClick={() => setIsOpen(!isOpen)}
          animate={{ rotate: isOpen ? 135 : 0 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Plus size={32} />
        </motion.button>
      </div>
      
      {/* Backdrop */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px] z-[-1] pointer-events-auto"
            onClick={() => setIsOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

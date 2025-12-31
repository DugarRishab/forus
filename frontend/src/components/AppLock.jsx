import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Fingerprint, Delete } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AppLock({ children }) {
  const { user } = useAuth();
  const [isLocked, setIsLocked] = useState(false); // Default to false for now, enable if PIN set
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  
  // TODO: Load saved PIN from local storage or user settings
  // For demo: verify against a hardcoded PIN '123456' or user defined
  const correctPin = '123456'; 

  useEffect(() => {
    // Check if lock should be enabled (e.g., from localStorage)
    const storedLock = localStorage.getItem('app_locked');
    if (storedLock === 'true') {
      setIsLocked(true);
    }
  }, []);

  const handleNumber = (num) => {
    if (pin.length < 6) {
      setPin(prev => prev + num);
      setError(false);
    }
  };

  const handleDelete = () => {
    setPin(prev => prev.slice(0, -1));
    setError(false);
  };

  useEffect(() => {
    if (pin.length === 6) {
      if (pin === correctPin) {
        setIsLocked(false);
        localStorage.setItem('app_locked', 'false');
        setPin('');
      } else {
        setError(true);
        setTimeout(() => setPin(''), 500);
      }
    }
  }, [pin]);

  if (!isLocked) return children;

  return (
    <div className="fixed inset-0 z-[60] bg-bg flex flex-col items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-sm flex flex-col items-center"
      >
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-primary to-secondary flex items-center justify-center text-white mb-6 shadow-xl">
          <Lock size={32} />
        </div>
        
        <h2 className="text-2xl font-bold mb-2">Welcome Back</h2>
        <p className="text-text-muted mb-8">Enter PIN to unlock</p>

        {/* PIN Dots */}
        <div className="flex gap-4 mb-10">
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              className={`w-4 h-4 rounded-full border-2 transition-colors ${
                i < pin.length 
                  ? error ? 'bg-error border-error' : 'bg-primary border-primary'
                  : 'border-border-light bg-transparent'
              }`}
              animate={error ? { x: [-5, 5, -5, 5, 0] } : {}}
            />
          ))}
        </div>

        {/* Numpad */}
        <div className="grid grid-cols-3 gap-6 w-full max-w-[280px]">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <button
              key={num}
              onClick={() => handleNumber(num)}
              className="w-16 h-16 rounded-full text-2xl font-medium hover:bg-bg-elevated active:bg-primary/10 transition-colors flex items-center justify-center"
            >
              {num}
            </button>
          ))}
          <div className="flex items-center justify-center">
            <Fingerprint size={32} className="text-primary cursor-pointer hover:scale-110 transition-transform" />
          </div>
          <button
            onClick={() => handleNumber(0)}
            className="w-16 h-16 rounded-full text-2xl font-medium hover:bg-bg-elevated active:bg-primary/10 transition-colors flex items-center justify-center"
          >
            0
          </button>
          <button
            onClick={handleDelete}
            className="w-16 h-16 rounded-full flex items-center justify-center text-text-muted hover:text-text hover:bg-bg-elevated transition-colors"
          >
            <Delete size={24} />
          </button>
        </div>
      </motion.div>
    </div>
  );
}

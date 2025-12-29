import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Settings, LogOut, Moon, Sun, Heart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function TopBar() {
  const { user, logout, updateProfile } = useAuth();
  const navigate = useNavigate();
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef(null);
  
  // Theme state
  const [theme, setTheme] = useState(document.documentElement.getAttribute('data-theme') || 'dark');

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    updateProfile({ settings: { theme: newTheme } });
  };

  const handleLogout = async () => {
    await logout();
    navigate('/auth/login');
  };

  return (
    <header className="fixed top-0 left-0 right-0 h-16 bg-bg-card/80 backdrop-blur-xl border-b border-border-light z-40 px-4 flex items-center justify-between shadow-sm">
      <Link to="/" className="flex items-center gap-2 group">
        <motion.div 
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          className="text-2xl"
        >
          💕
        </motion.div>
        <span className="font-display text-2xl text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary group-hover:opacity-80 transition-opacity">
          ForUs
        </span>
      </Link>

      <div className="relative" ref={menuRef}>
        <motion.button 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowMenu(!showMenu)}
          className="w-10 h-10 rounded-full p-0.5 bg-gradient-to-tr from-primary to-secondary"
        >
          <div className="w-full h-full rounded-full border-2 border-bg-card overflow-hidden bg-bg-card flex items-center justify-center">
            {user?.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              <User size={20} className="text-text-muted" />
            )}
          </div>
        </motion.button>

        <AnimatePresence>
          {showMenu && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="absolute right-0 top-14 w-72 bg-bg-card border border-border-light rounded-2xl shadow-2xl overflow-hidden z-50 ring-1 ring-black/5"
            >
              <div className="p-4 border-b border-border-light bg-bg-elevated/50">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-primary to-secondary p-0.5">
                    <div className="w-full h-full rounded-full bg-bg-card flex items-center justify-center overflow-hidden">
                      {user?.avatar ? (
                        <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                      ) : (
                        <User size={24} className="text-text-muted" />
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="font-bold text-lg leading-tight">{user?.name}</p>
                    <p className="text-xs text-text-muted">{user?.email}</p>
                  </div>
                </div>
                {user?.partner && (
                  <div className="flex items-center gap-1.5 text-xs text-primary bg-primary/10 px-2 py-1 rounded-full w-fit">
                    <Heart size={10} fill="currentColor" />
                    <span>Connected with {user.partner.name}</span>
                  </div>
                )}
              </div>

              <div className="p-2 flex flex-col gap-1">
                <Link 
                  to="/profile" 
                  className="flex items-center gap-3 w-full p-3 rounded-xl hover:bg-bg-elevated transition-colors text-left text-sm font-medium"
                  onClick={() => setShowMenu(false)}
                >
                  <div className="w-8 h-8 rounded-full bg-bg-elevated flex items-center justify-center text-text-secondary">
                    <User size={18} />
                  </div>
                  <div className="flex-1">
                    <p>Profile</p>
                    <p className="text-xs text-text-muted">Edit your info</p>
                  </div>
                </Link>

                <button 
                  onClick={toggleTheme}
                  className="flex items-center gap-3 w-full p-3 rounded-xl hover:bg-bg-elevated transition-colors text-left text-sm font-medium"
                >
                  <div className="w-8 h-8 rounded-full bg-bg-elevated flex items-center justify-center text-text-secondary">
                    {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                  </div>
                  <div className="flex-1">
                    <p>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</p>
                    <p className="text-xs text-text-muted">Switch theme</p>
                  </div>
                </button>

                <Link 
                  to="/settings" 
                  className="flex items-center gap-3 w-full p-3 rounded-xl hover:bg-bg-elevated transition-colors text-left text-sm font-medium"
                  onClick={() => setShowMenu(false)}
                >
                  <div className="w-8 h-8 rounded-full bg-bg-elevated flex items-center justify-center text-text-secondary">
                    <Settings size={18} />
                  </div>
                  <div className="flex-1">
                    <p>Settings</p>
                    <p className="text-xs text-text-muted">Manage account</p>
                  </div>
                </Link>

                <div className="h-px bg-border-light my-1" />

                <button 
                  onClick={handleLogout}
                  className="flex items-center gap-3 w-full p-3 rounded-xl hover:bg-error/10 text-error transition-colors text-left text-sm font-medium group"
                >
                  <div className="w-8 h-8 rounded-full bg-error/10 flex items-center justify-center group-hover:bg-error/20 transition-colors">
                    <LogOut size={18} />
                  </div>
                  <span>Log Out</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}

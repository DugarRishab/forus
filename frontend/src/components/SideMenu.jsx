import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, Home, MessageCircle, Calendar, Image, BookOpen, 
  Mail, CheckSquare, User, Settings, Heart, LogOut 
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const menuItems = [
  { to: '/dashboard', icon: Home, label: 'Home', emoji: '🏠' },
  { to: '/chat', icon: MessageCircle, label: 'Chat', emoji: '💬' },
  { to: '/calendar', icon: Calendar, label: 'Calendar', emoji: '📅' },
  { to: '/memories', icon: Image, label: 'Memories', emoji: '📸' },
  { to: '/stories', icon: BookOpen, label: 'Stories', emoji: '📖' },
  { to: '/letters', icon: Mail, label: 'Letters', emoji: '✉️' },
  { to: '/todos', icon: CheckSquare, label: 'Todos', emoji: '✅' },
  { divider: true },
  { to: '/profile', icon: User, label: 'Profile', emoji: '👤' },
  { to: '/settings', icon: Settings, label: 'Settings', emoji: '⚙️' },
];

export default function SideMenu({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const location = useLocation();

  const handleLogout = () => {
    if (confirm('Are you sure you want to logout?')) {
      logout();
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            onClick={onClose}
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-y-0 left-0 w-full max-w-sm bg-bg-card z-50 shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="p-6 bg-gradient-to-br from-primary/20 via-secondary/10 to-accent/5 border-b border-border-light">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">💕</span>
                  <span className="font-display text-2xl text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">
                    ForUs
                  </span>
                </div>
                <button 
                  onClick={onClose}
                  className="w-10 h-10 rounded-full bg-bg-card/50 flex items-center justify-center hover:bg-bg-card transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {/* User Info */}
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-primary to-secondary p-0.5">
                  <div className="w-full h-full rounded-full bg-bg-card flex items-center justify-center overflow-hidden">
                    {user?.avatar ? (
                      <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                    ) : (
                      <User size={24} className="text-text-muted" />
                    )}
                  </div>
                </div>
                <div>
                  <h3 className="font-bold text-lg leading-tight">{user?.name || 'Your Name'}</h3>
                  <p className="text-sm text-text-muted">{user?.email}</p>
                  {user?.partner && (
                    <div className="flex items-center gap-1.5 text-xs text-primary mt-1">
                      <Heart size={10} fill="currentColor" />
                      <span>with {user.partner.name}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto p-4">
              <div className="space-y-1">
                {menuItems.map((item, idx) => {
                  if (item.divider) {
                    return <div key={idx} className="h-px bg-border-light my-4" />;
                  }

                  const isActive = location.pathname === item.to;
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={onClose}
                      className={`flex items-center gap-4 px-4 py-3.5 rounded-xl transition-all ${
                        isActive 
                          ? 'bg-primary/10 text-primary' 
                          : 'hover:bg-bg-elevated text-text'
                      }`}
                    >
                      <span className="text-xl">{item.emoji}</span>
                      <span className="font-medium flex-1">{item.label}</span>
                      {isActive && (
                        <motion.div
                          layoutId="activeIndicator"
                          className="w-2 h-2 rounded-full bg-primary"
                        />
                      )}
                    </Link>
                  );
                })}
              </div>
            </nav>

            {/* Footer */}
            <div className="p-4 border-t border-border-light">
              <button 
                onClick={handleLogout}
                className="flex items-center gap-4 w-full px-4 py-3.5 rounded-xl text-error hover:bg-error/10 transition-colors"
              >
                <LogOut size={20} />
                <span className="font-medium">Log Out</span>
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

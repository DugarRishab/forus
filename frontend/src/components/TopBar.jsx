import { Menu } from 'lucide-react';
import { motion } from 'framer-motion';

export default function TopBar({ showLogo = true, onMenuClick }) {
  return (
    <header className="fixed top-0 left-0 right-0 h-16 bg-bg-card/80 backdrop-blur-xl border-b border-border-light z-40 px-4 flex items-center justify-between shadow-sm">
      {/* Left: Hamburger Menu */}
      <motion.button 
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={onMenuClick}
        className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-bg-elevated transition-colors"
      >
        <Menu size={22} className="text-text" />
      </motion.button>

      {/* Right: Logo (only on home) */}
      {showLogo ? (
        <div className="flex items-center gap-2">
          <motion.div 
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className="text-2xl"
          >
            💕
          </motion.div>
          <span className="font-display text-2xl text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">
            ForUs
          </span>
        </div>
      ) : (
        <div />
      )}
    </header>
  );
}

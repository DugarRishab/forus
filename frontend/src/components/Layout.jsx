import { useState } from 'react';
import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { MessageCircle, Calendar, Home, User } from 'lucide-react';
import TopBar from './TopBar';
import FAB from './FAB';
import SideMenu from './SideMenu';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const location = useLocation();
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    { to: '/dashboard', icon: Home, label: 'Home' },
    { to: '/chat', icon: MessageCircle, label: 'Chat' },
    { to: '/calendar', icon: Calendar, label: 'Calendar' },
    { to: '/profile', icon: User, label: 'Profile', isProfile: true },
  ];

  const isHome = location.pathname === '/dashboard' || location.pathname === '/';

  return (
    <div className="min-h-screen bg-bg text-text">
      <TopBar 
        showLogo={isHome} 
        onMenuClick={() => setMenuOpen(true)} 
      />
      
      <SideMenu isOpen={menuOpen} onClose={() => setMenuOpen(false)} />
      
      <main className="pt-20 pb-24 min-h-screen">
        <Outlet />
      </main>

      {isHome && <FAB />}
      
      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 h-20 bg-bg-card/90 backdrop-blur-xl border-t border-border-light flex justify-around items-center pb-safe z-40 shadow-[0_-5px_20px_rgba(0,0,0,0.1)]">
        {navItems.map(({ to, icon: Icon, label, isProfile }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `
              flex flex-col items-center gap-1 p-2 rounded-xl transition-all duration-300
              ${isActive ? 'text-primary -translate-y-1' : 'text-text-muted hover:text-text-secondary'}
            `}
          >
            {({ isActive }) => (
              <>
                {isProfile ? (
                  <div className={`w-7 h-7 rounded-full overflow-hidden border-2 ${isActive ? 'border-primary' : 'border-transparent'}`}>
                    {user?.avatar ? (
                      <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-bg-elevated flex items-center justify-center">
                        <User size={16} className="text-text-muted" />
                      </div>
                    )}
                  </div>
                ) : (
                  <Icon size={24} strokeWidth={2} />
                )}
                <span className="text-[10px] font-medium">{label}</span>
                {/* Active Indicator */}
                <span className={`w-1 h-1 rounded-full bg-primary transition-opacity duration-300 ${isActive ? 'opacity-100' : 'opacity-0'}`} />
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

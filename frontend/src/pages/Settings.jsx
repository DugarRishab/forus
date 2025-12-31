import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { User, Bell, Moon, Sun, LogOut, Heart, Flame, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { statsApi } from '../api/client';

export default function Settings() {
  const { user, logout, updateProfile } = useAuth();
  const [theme, setTheme] = useState(document.documentElement.getAttribute('data-theme') || 'dark');

  const { data: stats } = useQuery({
    queryKey: ['stats'],
    queryFn: async () => {
      const res = await statsApi.get();
      return res.data;
    }
  });

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    updateProfile({ settings: { theme: newTheme } });
  };

  const handleLogout = () => {
    if (confirm('Are you sure you want to logout?')) {
      logout();
    }
  };

  return (
    <div className="page-content animate-fade-in">
      <h1 className="mb-lg">⚙️ Settings</h1>

      {/* Profile Card */}
      <div className="card mb-lg">
        <div className="flex items-center gap-md">
          <div className="avatar avatar-lg">
            {user?.avatar ? (
              <img src={user.avatar} alt={user.name} className="avatar avatar-lg" />
            ) : (
              user?.name?.[0] || user?.email?.[0] || '💕'
            )}
          </div>
          <div>
            <h3 style={{ margin: 0 }}>{user?.name || 'Your Name'}</h3>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.875rem' }}>
              {user?.email}
            </p>
          </div>
        </div>

        {stats?.partner && (
          <div className="flex items-center gap-sm mt-lg" style={{ paddingTop: '1rem', borderTop: '1px solid var(--border-light)' }}>
            <Heart size={16} className="text-primary" fill="currentColor" />
            <span>Connected with <strong>{stats.partner.name}</strong></span>
          </div>
        )}
      </div>

      {/* Stats Card */}
      {stats && (
        <div className="card mb-lg">
          <h3 className="mb-md">💕 Your Journey</h3>
          
          <div className="flex items-center gap-md mb-md">
            <div
              className="flex items-center justify-center"
              style={{
                width: 48,
                height: 48,
                borderRadius: 'var(--radius-md)',
                background: 'var(--primary-soft)'
              }}
            >
              <Flame size={24} className="text-primary" />
            </div>
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: 600 }}>
                {stats.streak?.current || 0} 🔥
              </div>
              <div className="text-muted" style={{ fontSize: '0.875rem' }}>
                Day streak
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
            <StatItem label="Days together" value={stats.stats?.daysTogether || 0} />
            <StatItem label="Messages" value={stats.stats?.messageCount || 0} />
            <StatItem label="Letters" value={stats.stats?.letterCount || 0} />
          </div>
        </div>
      )}

      {/* Settings List */}
      <div className="card">
        <SettingRow
          icon={<User size={20} />}
          label="Edit Profile"
          onClick={() => {}}
        />
        
        <SettingRow
          icon={<Bell size={20} />}
          label="Notifications"
          onClick={() => {}}
          value={user?.settings?.pushNotifications ? 'On' : 'Off'}
        />
        
        <SettingRow
          icon={theme === 'dark' ? <Moon size={20} /> : <Sun size={20} />}
          label="Dark Mode"
          onClick={toggleTheme}
          value={theme === 'dark' ? 'On' : 'Off'}
        />

        <SettingRow
          icon={<Lock size={20} />}
          label="App PIN"
          onClick={() => alert('App PIN setup coming soon!')}
          value="Set"
        />
        
        <SettingRow
          icon={<LogOut size={20} />}
          label="Logout"
          onClick={handleLogout}
          danger
        />
      </div>
    </div>
  );
}

function StatItem({ label, value }) {
  return (
    <div className="text-center" style={{ padding: '0.5rem' }}>
      <div style={{ fontSize: '1.25rem', fontWeight: 600 }}>{value}</div>
      <div className="text-muted" style={{ fontSize: '0.75rem' }}>{label}</div>
    </div>
  );
}

function SettingRow({ icon, label, value, onClick, danger }) {
  return (
    <motion.button
      className="flex items-center w-full"
      style={{
        padding: '1rem 0',
        background: 'none',
        border: 'none',
        borderBottom: '1px solid var(--border-light)',
        cursor: 'pointer',
        color: danger ? 'var(--error)' : 'var(--text)'
      }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
    >
      <span style={{ marginRight: '1rem', opacity: 0.7 }}>{icon}</span>
      <span className="flex-1 text-left">{label}</span>
      {value && <span className="text-muted">{value}</span>}
    </motion.button>
  );
}

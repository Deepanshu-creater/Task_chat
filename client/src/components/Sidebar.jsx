import React from 'react';
import { MessageSquare, UserPlus, Settings, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Sidebar({ activeView, setActiveView }) {
  const { user, logout } = useAuth();

  const getInitials = (name) => {
    if (!name) return '?';
    return name.slice(0, 2).toUpperCase();
  };

  const navItems = [
    { id: 'chats', label: 'Chats', icon: MessageSquare },
    { id: 'search', label: 'Search', icon: UserPlus },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="sidebar-panel">
      {/* Brand logo block */}
      <div 
        style={{
          fontFamily: "'Space Grotesk', sans-serif",
          fontWeight: 900,
          fontSize: '20px',
          color: 'var(--color-bright-peach)',
          cursor: 'pointer',
          userSelect: 'none',
          padding: '8px 12px',
          border: '2px solid var(--color-bright-peach)',
          transform: 'rotate(-4deg)'
        }}
        onClick={() => setActiveView('chats')}
      >
        U&M
      </div>

      {/* Nav List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%', alignItems: 'center' }}>
        {navItems.map((item) => {
          const IconComponent = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              className="btn-brutal-icon"
              style={{
                backgroundColor: isActive ? 'var(--color-forest-green)' : 'var(--color-slate)',
                borderColor: isActive ? 'var(--color-bright-peach)' : 'var(--color-pure-black)',
                color: isActive ? 'var(--color-bright-peach)' : 'var(--color-pure-white)',
              }}
              title={item.label}
            >
              <IconComponent size={20} />
            </button>
          );
        })}
      </div>

      {/* Bottom Profile initials and Logout */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center' }}>
        <div 
          className="avatar-brutal" 
          style={{ 
            backgroundColor: user?.avatarColor || 'var(--color-dark-violet)', 
            width: '40px', 
            height: '40px',
            fontSize: '14px' 
          }}
          title={user?.username}
        >
          {getInitials(user?.username)}
        </div>
        <button 
          onClick={logout} 
          className="btn-brutal-icon" 
          style={{ border: '2px solid var(--color-pure-black)' }} 
          title="Log Out"
        >
          <LogOut size={16} />
        </button>
      </div>
    </div>
  );
}

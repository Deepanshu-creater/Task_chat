import React, { useState } from 'react';
import { LogOut, ChevronRight, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Settings() {
  const { user, logout } = useAuth();
  const [notifications, setNotifications] = useState(true);
  const [activeTheme, setActiveTheme] = useState('Dark Violet');

  const getInitials = (name) => {
    if (!name) return '?';
    return name.slice(0, 2).toUpperCase();
  };

  const menuItems = [
    { label: 'Edit Profile' },
    { label: 'Change Password' },
    { label: 'Privacy' }
  ];

  const handleThemeChange = () => {
    // Cycles accent colors
    const themes = ['Dark Violet', 'Deep Green', 'Bright Peach'];
    const nextIdx = (themes.indexOf(activeTheme) + 1) % themes.length;
    const nextTheme = themes[nextIdx];
    setActiveTheme(nextTheme);

    // Apply color values to root variables
    const root = document.documentElement;
    if (nextTheme === 'Dark Violet') {
      root.style.setProperty('--color-bright-peach', '#FFB07C');
      root.style.setProperty('--color-forest-green', '#1E4D34');
    } else if (nextTheme === 'Deep Green') {
      root.style.setProperty('--color-bright-peach', '#1E4D34');
      root.style.setProperty('--color-forest-green', '#FFB07C');
    } else if (nextTheme === 'Bright Peach') {
      root.style.setProperty('--color-bright-peach', '#6B4CFF');
      root.style.setProperty('--color-forest-green', '#FFB07C');
    }
  };

  return (
    <div className="list-panel">
      {/* Header Bar */}
      <div className="header-brutal" style={{ borderBottom: '3px solid var(--color-pure-black)' }}>
        <h2 style={{ fontSize: '20px', color: 'var(--color-pure-white)' }}>Profile Settings</h2>
      </div>

      {/* Profile Details Block */}
      <div 
        style={{ 
          padding: '28px 24px', 
          borderBottom: '3px solid var(--color-pure-black)',
          backgroundColor: 'var(--color-charcoal)',
          textAlign: 'center'
        }}
      >
        <div 
          className="avatar-brutal avatar-large"
          style={{
            backgroundColor: user?.avatarColor || 'var(--color-dark-violet)',
            boxShadow: '6px 6px 0px var(--color-pure-black)',
            marginBottom: '16px'
          }}
        >
          {getInitials(user?.username)}
        </div>
        
        <h3 
          style={{ 
            fontSize: '22px', 
            color: 'var(--color-pure-white)', 
            marginBottom: '4px',
            textTransform: 'none'
          }}
        >
          {user?.username}
        </h3>
        
        <p style={{ fontSize: '13px', color: '#8A8A9A', marginBottom: '8px' }}>
          {user?.email}
        </p>

        <span style={{ fontSize: '12px', color: 'var(--color-bright-peach)', fontWeight: 700 }}>
          ● Active Account
        </span>
      </div>

      {/* Account Settings Menu */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        <div style={{ padding: '16px 20px 4px 20px' }}>
          <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--color-bright-peach)', letterSpacing: '1px', textTransform: 'uppercase' }}>
            Account settings
          </span>
        </div>

        {menuItems.map((item, idx) => (
          <div
            key={idx}
            className="list-item-brutal"
            style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <span style={{ fontSize: '15px', fontWeight: 600 }}>{item.label}</span>
            <ChevronRight size={16} style={{ color: '#8A8A9A' }} />
          </div>
        ))}

        <div style={{ padding: '24px 20px 4px 20px' }}>
          <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--color-bright-peach)', letterSpacing: '1px', textTransform: 'uppercase' }}>
            App settings
          </span>
        </div>

        {/* Notifications Toggle */}
        <div
          className="list-item-brutal"
          style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <span style={{ fontSize: '15px', fontWeight: 600 }}>Notifications</span>
          <button 
            type="button"
            onClick={() => setNotifications(!notifications)}
            style={{
              width: '44px',
              height: '24px',
              border: '2px solid var(--color-pure-black)',
              backgroundColor: notifications ? 'var(--color-bright-peach)' : 'var(--color-slate)',
              cursor: 'pointer',
              position: 'relative',
              transition: 'background-color 0.15s ease'
            }}
          >
            <div 
              style={{
                width: '16px',
                height: '16px',
                backgroundColor: 'var(--color-pure-black)',
                position: 'absolute',
                top: '2px',
                left: notifications ? '22px' : '2px',
                transition: 'left 0.15s ease'
              }}
            />
          </button>
        </div>

        {/* Theme select item */}
        <div
          onClick={handleThemeChange}
          className="list-item-brutal"
          style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <span style={{ fontSize: '15px', fontWeight: 600 }}>Theme</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <span style={{ fontSize: '13px', color: 'var(--color-bright-peach)', fontWeight: 700 }}>
              {activeTheme}
            </span>
            <ChevronRight size={16} style={{ color: '#8A8A9A' }} />
          </div>
        </div>

        {/* Logout button */}
        <div style={{ padding: '32px 20px' }}>
          <button 
            onClick={logout} 
            className="btn-brutal"
            style={{ width: '100%', backgroundColor: 'var(--color-bright-peach)', border: '3px solid var(--color-pure-black)' }}
          >
            <LogOut size={16} /> Log Out Account
          </button>
        </div>
      </div>
    </div>
  );
}

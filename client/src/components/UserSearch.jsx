import React, { useEffect, useState } from 'react';
import { Search, ArrowLeft } from 'lucide-react';
import { api } from '../utils/api';

export default function UserSearch({ onSelectUser, setActiveView }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  // Search users based on query
  const searchUsers = async (query) => {
    setLoading(true);
    try {
      const data = await api.get(`/users?search=${encodeURIComponent(query)}`);
      setUsers(data);
    } catch (err) {
      console.error('[UserSearch] Failed to search users:', err);
    } finally {
      setLoading(false);
    }
  };

  // Trigger search on typing or initial mount
  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      searchUsers(searchTerm);
    }, 300); // Debounce API requests

    return () => clearTimeout(delayDebounce);
  }, [searchTerm]);

  const getInitials = (name) => {
    if (!name) return '?';
    return name.slice(0, 2).toUpperCase();
  };

  const handleSelect = (user) => {
    onSelectUser(user);
    setActiveView('chats');
  };

  return (
    <div className="list-panel">
      {/* Header Bar */}
      <div className="header-brutal" style={{ borderBottom: '3px solid var(--color-pure-black)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button 
            onClick={() => setActiveView('chats')} 
            className="btn-brutal-icon"
            style={{ width: '32px', height: '32px', border: '2px solid var(--color-pure-black)' }}
          >
            <ArrowLeft size={14} />
          </button>
          <h2 style={{ fontSize: '20px', color: 'var(--color-pure-white)' }}>Find People</h2>
        </div>
      </div>

      {/* Search Input Bar */}
      <div 
        style={{ 
          padding: '16px 20px', 
          borderBottom: '3px solid var(--color-pure-black)',
          position: 'relative'
        }}
      >
        <input
          type="text"
          placeholder="Search name or email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="input-brutal"
          style={{ paddingLeft: '40px', height: '40px', fontSize: '14px' }}
        />
        <Search 
          size={16} 
          style={{ 
            position: 'absolute', 
            left: '32px', 
            top: '50%', 
            transform: 'translateY(-50%)', 
            color: '#8A8A9A' 
          }} 
        />
      </div>

      {/* Suggested / Results List */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        <div style={{ padding: '16px 20px 8px 20px' }}>
          <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--color-bright-peach)', letterSpacing: '1px', textTransform: 'uppercase' }}>
            {searchTerm ? 'Search Results' : 'Suggested Users'}
          </span>
        </div>

        {loading ? (
          <div style={{ padding: '24px', textAlign: 'center', color: '#8A8A9A' }}>Searching users...</div>
        ) : users.length === 0 ? (
          <div style={{ padding: '32px 24px', textAlign: 'center', color: '#8A8A9A' }}>
            {searchTerm ? 'No users found matching query' : 'Type to search for users!'}
          </div>
        ) : (
          users.map((item) => (
            <div
              key={item.id}
              onClick={() => handleSelect(item)}
              className="list-item-brutal"
            >
              <div 
                className="avatar-brutal"
                style={{
                  backgroundColor: item.avatarColor || 'var(--color-dark-violet)',
                  width: '40px',
                  height: '40px',
                  fontSize: '13px'
                }}
              >
                {getInitials(item.username)}
              </div>

              <div style={{ flex: 1 }}>
                <h4 
                  style={{ 
                    fontSize: '15px', 
                    color: 'var(--color-pure-white)', 
                    textTransform: 'none',
                    fontWeight: 700 
                  }}
                >
                  {item.username}
                </h4>
                <p style={{ fontSize: '12px', color: '#8A8A9A' }}>
                  {item.email}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

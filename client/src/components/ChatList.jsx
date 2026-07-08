import React, { useEffect, useState } from 'react';
import { Search, Plus } from 'lucide-react';
import { api } from '../utils/api';
import { useSocket } from '../context/SocketContext';

export default function ChatList({ activeChatUser, onSelectUser, setActiveView }) {
  const { socket, onlineUsers, typingUsers } = useSocket();
  const [conversations, setConversations] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  // Fetch initial conversations list
  const fetchConversations = async () => {
    try {
      const data = await api.get('/messages/conversations');
      setConversations(data);
    } catch (err) {
      console.error('[ChatList] Failed to fetch conversations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, []);

  // Socket listeners to update conversations list in real-time
  useEffect(() => {
    if (!socket) return;

    const handleMessageUpdate = (msg) => {
      setConversations((prevConvs) => {
        const senderId = msg.sender.toString();
        const recipientId = msg.recipient.toString();
        const currentUserId = localStorage.getItem('token') 
          ? JSON.parse(atob(localStorage.getItem('token').split('.')[1])).id 
          : null;

        if (!currentUserId) return prevConvs;

        const otherUserId = senderId === currentUserId ? recipientId : senderId;
        const existingIdx = prevConvs.findIndex((c) => c.user.id.toString() === otherUserId.toString());

        if (existingIdx !== -1) {
          // Update last message & move to top
          const updated = [...prevConvs];
          updated[existingIdx] = {
            ...updated[existingIdx],
            lastMessage: {
              content: msg.content,
              sender: msg.sender,
              createdAt: msg.createdAt
            }
          };
          // Sort to move most recent to top
          return updated.sort((a, b) => new Date(b.lastMessage.createdAt) - new Date(a.lastMessage.createdAt));
        } else {
          // Refetch to pull complete user information for the new thread
          fetchConversations();
          return prevConvs;
        }
      });
    };

    socket.on('receive-message', handleMessageUpdate);
    socket.on('message-sent', handleMessageUpdate);

    return () => {
      socket.off('receive-message', handleMessageUpdate);
      socket.off('message-sent', handleMessageUpdate);
    };
  }, [socket]);

  // Format timestamps nicely
  const formatTime = (isoString) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    const now = new Date();
    
    // Check if today
    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    
    // Check if yesterday
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    }

    // Otherwise return date
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const getInitials = (name) => {
    if (!name) return '?';
    return name.slice(0, 2).toUpperCase();
  };

  // Filter conversations based on search search input
  const filteredConversations = conversations.filter((c) =>
    c.user.username.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="list-panel">
      {/* Title Header with "+" Trigger */}
      <div 
        className="header-brutal" 
        style={{
          borderBottom: '3px solid var(--color-pure-black)'
        }}
      >
        <h2 style={{ fontSize: '24px', color: 'var(--color-pure-white)' }}>Chats</h2>
        <button 
          onClick={() => setActiveView('search')} 
          className="btn-brutal-icon"
          style={{ width: '36px', height: '36px', border: '2px solid var(--color-pure-black)' }}
        >
          <Plus size={18} />
        </button>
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
          placeholder="Search chats..."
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

      {/* Conversations List */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {loading ? (
          <div style={{ padding: '24px', textAlign: 'center', color: '#8A8A9A' }}>Loading conversations...</div>
        ) : filteredConversations.length === 0 ? (
          <div style={{ padding: '32px 24px', textAlign: 'center', color: '#8A8A9A' }}>
            {searchTerm ? 'No conversations found' : 'No active chats. Click "+" to find users!'}
          </div>
        ) : (
          filteredConversations.map((conv) => {
            const isOnline = onlineUsers.includes(conv.user.id.toString());
            const isTyping = typingUsers[conv.user.id.toString()];
            const isSelected = activeChatUser?.id.toString() === conv.user.id.toString();

            return (
              <div
                key={conv.user.id}
                onClick={() => onSelectUser(conv.user)}
                className={`list-item-brutal ${isSelected ? 'active' : ''}`}
              >
                {/* Avatar block */}
                <div 
                  className="avatar-brutal"
                  style={{
                    backgroundColor: conv.user.avatarColor || 'var(--color-forest-green)',
                    width: '44px',
                    height: '44px',
                    fontSize: '14px',
                    position: 'relative',
                    flexShrink: 0
                  }}
                >
                  {getInitials(conv.user.username)}
                  
                  {/* Status Indicator Dot */}
                  <span 
                    className={`status-dot ${isOnline ? 'online' : ''}`}
                    style={{
                      position: 'absolute',
                      bottom: '-2px',
                      right: '-2px',
                    }}
                  />
                </div>

                {/* Content Block */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '4px' }}>
                    <h4 
                      style={{ 
                        fontSize: '16px', 
                        color: 'var(--color-pure-white)', 
                        textTransform: 'none',
                        fontFamily: "'Outfit', sans-serif",
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {conv.user.username}
                    </h4>
                    <span style={{ fontSize: '11px', color: '#8A8A9A', flexShrink: 0 }}>
                      {formatTime(conv.lastMessage.createdAt)}
                    </span>
                  </div>
                  
                  <p 
                    style={{ 
                      fontSize: '13px', 
                      color: isTyping ? 'var(--color-bright-peach)' : '#8A8A9A',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      fontWeight: isTyping ? 700 : 400
                    }}
                  >
                    {isTyping ? (
                      'Typing...'
                    ) : (
                      conv.lastMessage.content
                    )}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

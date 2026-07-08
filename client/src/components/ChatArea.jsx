import React, { useEffect, useState, useRef } from 'react';
import { ArrowLeft, Send, Paperclip, MoreVertical } from 'lucide-react';
import { api } from '../utils/api';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';

export default function ChatArea({ activeChatUser, onCloseChat }) {
  const { user } = useAuth();
  const { socket, onlineUsers, typingUsers } = useSocket();
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(true);
  
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const [localTypingState, setLocalTypingState] = useState(false);

  // Fetch messages between current user and active user
  useEffect(() => {
    if (!activeChatUser) return;
    
    const fetchMessages = async () => {
      setLoading(true);
      try {
        const data = await api.get(`/messages/${activeChatUser.id}`);
        setMessages(data);
      } catch (err) {
        console.error('[ChatArea] Failed to load messages:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchMessages();
  }, [activeChatUser]);

  // Scroll to bottom helper
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, typingUsers]);

  // Handle incoming real-time messages
  useEffect(() => {
    if (!socket || !activeChatUser) return;

    const handleReceiveMessage = (msg) => {
      // Check if message belongs to this conversation
      const senderId = msg.sender.toString();
      if (senderId === activeChatUser.id.toString()) {
        setMessages((prev) => [...prev, msg]);
      }
    };

    const handleMessageSent = (msg) => {
      // Check if this message was sent to the active chat partner
      const recipientId = msg.recipient.toString();
      if (recipientId === activeChatUser.id.toString()) {
        setMessages((prev) => [...prev, msg]);
      }
    };

    socket.on('receive-message', handleReceiveMessage);
    socket.on('message-sent', handleMessageSent);

    return () => {
      socket.off('receive-message', handleReceiveMessage);
      socket.off('message-sent', handleMessageSent);
    };
  }, [socket, activeChatUser]);

  // Handle typing status triggers
  const handleInputChange = (e) => {
    setInputValue(e.target.value);
    
    if (!socket || !activeChatUser) return;

    if (!localTypingState) {
      setLocalTypingState(true);
      socket.emit('typing-start', { recipientId: activeChatUser.id });
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing-stop', { recipientId: activeChatUser.id });
      setLocalTypingState(false);
    }, 2000);
  };

  // Submit message
  const handleSend = (e) => {
    e.preventDefault();
    if (!inputValue.trim() || !socket || !activeChatUser) return;

    // Clear typing timeout and emit stop event immediately
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    socket.emit('typing-stop', { recipientId: activeChatUser.id });
    setLocalTypingState(false);

    // Emit send message event
    socket.emit('send-message', {
      recipientId: activeChatUser.id,
      content: inputValue
    });

    setInputValue('');
  };

  // Format message bubble time
  const formatTime = (isoString) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (!activeChatUser) {
    return (
      <div 
        className="chat-panel" 
        style={{ 
          alignItems: 'center', 
          justifyContent: 'center', 
          padding: '40px',
          textAlign: 'center' 
        }}
      >
        <div 
          className="card-brutal"
          style={{
            maxWidth: '380px',
            backgroundColor: 'var(--color-slate)',
            borderColor: 'var(--color-forest-green)',
            transform: 'rotate(1deg)'
          }}
        >
          <h3 style={{ color: 'var(--color-bright-peach)', marginBottom: '12px' }}>U&ME Brutal Chat</h3>
          <p style={{ color: '#8A8A9A', fontSize: '14px', lineHeight: '1.6' }}>
            Select a contact from the list or click "+" to find users and start messaging in real-time.
          </p>
        </div>
      </div>
    );
  }

  const isOnline = onlineUsers.includes(activeChatUser.id.toString());
  const isTyping = typingUsers[activeChatUser.id.toString()];
  const initials = activeChatUser.username.slice(0, 2).toUpperCase();

  return (
    <div className="chat-panel">
      {/* Header Panel */}
      <div className="header-brutal" style={{ borderBottom: '3px solid var(--color-pure-black)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {/* Mobile Back trigger */}
          <button 
            onClick={onCloseChat} 
            className="btn-brutal-icon"
            style={{ 
              display: 'flex', 
              width: '36px', 
              height: '36px', 
              border: '2px solid var(--color-pure-black)',
              marginRight: '4px' 
            }}
          >
            <ArrowLeft size={16} />
          </button>

          {/* User Profile Avatar details */}
          <div 
            className="avatar-brutal"
            style={{ 
              backgroundColor: activeChatUser.avatarColor || 'var(--color-dark-violet)',
              width: '44px',
              height: '44px',
              fontSize: '14px'
            }}
          >
            {initials}
          </div>

          <div>
            <h3 style={{ fontSize: '18px', textTransform: 'none', color: 'var(--color-pure-white)' }}>
              {activeChatUser.username}
            </h3>
            <span style={{ fontSize: '12px', color: isOnline ? 'var(--color-bright-peach)' : '#8A8A9A', fontWeight: 600 }}>
              {isOnline ? 'Online' : 'Offline'}
            </span>
          </div>
        </div>

        <button className="btn-brutal-icon" style={{ width: '36px', height: '36px', border: '2px solid var(--color-pure-black)' }}>
          <MoreVertical size={16} />
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div 
        style={{ 
          flex: 1, 
          overflowY: 'auto', 
          padding: '24px', 
          display: 'flex', 
          flexDirection: 'column'
        }}
      >
        {loading ? (
          <div style={{ margin: 'auto', color: '#8A8A9A' }}>Loading conversation history...</div>
        ) : messages.length === 0 ? (
          <div style={{ margin: 'auto', textAlign: 'center', color: '#8A8A9A', padding: '0 20px' }}>
            <p style={{ fontWeight: 600, color: 'var(--color-bright-peach)' }}>No messages yet.</p>
            <p style={{ fontSize: '13px' }}>Say hello to start the conversation!</p>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isMe = msg.sender.toString() === user?.id.toString();
            return (
              <div 
                key={msg._id || idx} 
                className={`message-bubble ${isMe ? 'outgoing' : 'incoming'}`}
              >
                <div>{msg.content}</div>
                <div 
                  style={{ 
                    fontSize: '9px', 
                    textAlign: 'right', 
                    marginTop: '6px', 
                    color: isMe ? '#404040' : '#d0d0d0',
                    fontWeight: 600
                  }}
                >
                  {formatTime(msg.createdAt)}
                </div>
              </div>
            );
          })
        )}

        {/* Real-time Partner Typing status */}
        {isTyping && (
          <div 
            className="message-bubble incoming"
            style={{ 
              backgroundColor: 'var(--color-deep-green)',
              borderStyle: 'dashed',
              padding: '10px 16px',
              fontStyle: 'italic',
              color: 'var(--color-bright-peach)',
              fontWeight: 600,
              fontSize: '13px'
            }}
          >
            typing...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Action Form */}
      <form 
        onSubmit={handleSend}
        style={{ 
          padding: '20px 24px', 
          borderTop: '3px solid var(--color-pure-black)',
          backgroundColor: 'var(--color-slate)',
          display: 'flex',
          gap: '12px',
          alignItems: 'center'
        }}
      >
        <button 
          type="button" 
          className="btn-brutal-icon"
          style={{ width: '48px', height: '48px', flexShrink: 0 }}
        >
          <Paperclip size={18} />
        </button>

        <input
          type="text"
          placeholder={`Type a message for ${activeChatUser.username}...`}
          value={inputValue}
          onChange={handleInputChange}
          className="input-brutal"
          style={{ height: '48px' }}
        />

        <button 
          type="submit" 
          className="btn-brutal"
          disabled={!inputValue.trim()}
          style={{ 
            height: '48px', 
            width: '48px', 
            padding: 0,
            flexShrink: 0,
            backgroundColor: inputValue.trim() ? 'var(--color-bright-peach)' : 'var(--color-dim-gray)'
          }}
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
}

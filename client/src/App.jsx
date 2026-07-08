import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import ChatList from './components/ChatList';
import ChatArea from './components/ChatArea';
import UserSearch from './components/UserSearch';
import Settings from './components/Settings';

function App() {
  const { user, loading, login, signup } = useAuth();
  const [isLoginView, setIsLoginView] = useState(true);
  const [activeView, setActiveView] = useState('chats'); // 'chats', 'search', 'settings'
  const [activeChatUser, setActiveChatUser] = useState(null);
  
  // Auth Form State
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [avatarColor, setAvatarColor] = useState('#6B4CFF'); // Default Dark Violet
  const [errorMsg, setErrorMsg] = useState('');

  // Mobile Layout Detection
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      if (isLoginView) {
        await login(email, password);
      } else {
        await signup(username, email, password, avatarColor);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed. Please try again.');
    }
  };

  const getPanelComponent = () => {
    switch (activeView) {
      case 'chats':
        return (
          <ChatList
            activeChatUser={activeChatUser}
            onSelectUser={setActiveChatUser}
            setActiveView={setActiveView}
          />
        );
      case 'search':
        return (
          <UserSearch
            onSelectUser={setActiveChatUser}
            setActiveView={setActiveView}
          />
        );
      case 'settings':
        return <Settings />;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', width: '100vw', height: '100vh', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--color-charcoal)' }}>
        <div style={{ fontFamily: 'Space Grotesk', fontSize: '24px', fontWeight: 800, color: 'var(--color-bright-peach)', letterSpacing: '2px', textTransform: 'uppercase' }}>
          Loading U&ME...
        </div>
      </div>
    );
  }

  // Not Authenticated -> Render Login / Sign Up Page
  if (!user) {
    const avatarOptions = ['#6B4CFF', '#1E4D34', '#FFB07C', '#0F2E1F', '#FF4C4C'];
    return (
      <div className="auth-wrapper">
        <div className="auth-card">
          <h1 className="auth-title">U&ME</h1>
          <p className="auth-subtitle">
            {isLoginView ? 'Welcome back! Sign in to continue.' : 'Create an account to start chatting.'}
          </p>

          {errorMsg && (
            <div 
              style={{ 
                backgroundColor: '#FF4C4C', 
                color: '#ffffff', 
                border: '3px solid #000000', 
                padding: '12px', 
                marginBottom: '20px', 
                fontSize: '14px',
                fontWeight: 700 
              }}
            >
              ⚠ {errorMsg}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {!isLoginView && (
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: 700 }}>USERNAME</label>
                <input
                  type="text"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="input-brutal"
                  required={!isLoginView}
                />
              </div>
            )}

            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: 700 }}>EMAIL ADDRESS</label>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-brutal"
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: 700 }}>PASSWORD</label>
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-brutal"
                required
              />
            </div>

            {/* Avatar Color Picker (Only during Signup) */}
            {!isLoginView && (
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: 700 }}>CHOOSE AVATAR COLOR</label>
                <div style={{ display: 'flex', gap: '12px' }}>
                  {avatarOptions.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setAvatarColor(color)}
                      style={{
                        width: '36px',
                        height: '36px',
                        backgroundColor: color,
                        border: '3px solid #000000',
                        boxShadow: avatarColor === color ? '3px 3px 0px #000000' : 'none',
                        transform: avatarColor === color ? 'translate(-2px, -2px)' : 'none',
                        cursor: 'pointer'
                      }}
                    />
                  ))}
                </div>
              </div>
            )}

            <button 
              type="submit" 
              className="btn-brutal" 
              style={{ marginTop: '12px', width: '100%' }}
            >
              {isLoginView ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '14px' }}>
            <span style={{ color: '#8A8A9A' }}>
              {isLoginView ? "Don't have an account? " : "Already have an account? "}
            </span>
            <button
              onClick={() => {
                setIsLoginView(!isLoginView);
                setErrorMsg('');
              }}
              style={{ 
                background: 'none', 
                border: 'none', 
                color: 'var(--color-bright-peach)', 
                fontWeight: 700, 
                cursor: 'pointer',
                textDecoration: 'underline' 
              }}
            >
              {isLoginView ? 'Sign up' : 'Sign in'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Authenticated -> Render Layout
  return (
    <div className="app-container">
      {/* 1. Navigation Sidebar */}
      <Sidebar activeView={activeView} setActiveView={setActiveView} />

      {/* 2. List Panel (Chats, Search, Settings) */}
      {/* On mobile, if a chat is active, we hide the list panel so chat covers full screen */}
      {(!isMobile || !activeChatUser) && getPanelComponent()}

      {/* 3. Real-time Chat Area */}
      {/* On desktop, always show chat panel. On mobile, show only when active user is selected */}
      {(!isMobile || activeChatUser) && (
        <ChatArea
          activeChatUser={activeChatUser}
          onCloseChat={() => setActiveChatUser(null)}
        />
      )}
    </div>
  );
}

export default App;

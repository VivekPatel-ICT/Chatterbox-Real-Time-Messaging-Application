// chatterbox/frontend/lib/SocketContext.js
// chatterbox/frontend/lib/SocketContext.js
import { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const { token, isAuthenticated } = useAuth(); // NEW: Access auth for logout trigger

  useEffect(() => {
    if (isAuthenticated && token) {
      // FIXED: Correct WebSocket URL (removed "Weights://" typo)
      const newSocket = new WebSocket(`ws://localhost:8000/ws/${token}`);
      newSocket.onopen = () => {
        console.log('WebSocket Connected');
        setSocket(newSocket);
        // Request initial online users list
        newSocket.send(JSON.stringify({ type: 'get_online_users', data: {} }));
      };
      newSocket.onmessage = (event) => {
        const message = JSON.parse(event.data);
        console.log('Received WS message:', message); // Debug log
        // Handle initial online users list
        if (message.type === 'online_users') {
          setOnlineUsers(message.data.user_ids || []);
        }
        // FIXED: Handle real-time status updates globally
        else if (message.type === 'user_status') {
          const { user_id, status } = message.data;
          setOnlineUsers(prev => {
            if (status === 'online') {
              if (!prev.includes(user_id)) {
                console.log(`User ${user_id} now online`); // Debug
                return [...prev, user_id];
              }
            } else {
              console.log(`User ${user_id} now offline`); // Debug
              return prev.filter(id => id !== user_id);
            }
            return prev;
          });
        }
        // Dispatch ALL messages via custom event for component-specific handling (e.g., new_message, typing)
        window.dispatchEvent(new CustomEvent('websocket_message', { detail: message }));
      };
      // NEW: Handle close for invalid token (e.g., 1006 for rejected/expired)
      newSocket.onclose = (event) => {
        console.log('WebSocket Disconnected:', event.code, event.reason);
        setSocket(null);
        setOnlineUsers([]);
        // FIXED: If invalid token (rejected before accept, code 1006 + reason check), trigger logout via custom event
        if (event.code === 1006 && (event.reason?.includes('Invalid token') || event.wasClean === false)) {
          window.dispatchEvent(new CustomEvent('auth_invalid_token', { detail: event }));
        }
      };
      newSocket.onerror = (error) => {
        console.error('WebSocket Error:', error);
      };
      return () => {
        if (newSocket.readyState === WebSocket.OPEN) {
          newSocket.close();
        }
      };
    } else {
      // Cleanup if not authenticated
      setSocket(null);
      setOnlineUsers([]);
    }
  }, [isAuthenticated, token]);

  // NEW: Listen for invalid token event and trigger logout (integrates with AuthContext)
  useEffect(() => {
    const handleInvalidToken = () => {
      // This will be caught by AuthContext's logout (via shared state)
      window.location.href = '/login'; // Fallback redirect
    };
    window.addEventListener('auth_invalid_token', handleInvalidToken);
    return () => window.removeEventListener('auth_invalid_token', handleInvalidToken);
  }, []);

  const sendMessage = (message) => {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    } else {
      console.warn('WebSocket not connected, cannot send message');
    }
  };

  const value = {
    socket,
    sendMessage,
    onlineUsers,
    isConnected: socket?.readyState === WebSocket.OPEN
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};
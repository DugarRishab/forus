import { createContext, useContext, useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [partnerOnline, setPartnerOnline] = useState(false);
  const reconnectAttempts = useRef(0);

  useEffect(() => {
    if (!isAuthenticated) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setIsConnected(false);
      }
      return;
    }

    // Connect to socket
    const socketUrl = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL?.replace('/api/v1', '') || window.location.origin;
    const newSocket = io(socketUrl, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });

    newSocket.on('connect', () => {
      console.log('🔌 Socket connected');
      setIsConnected(true);
      reconnectAttempts.current = 0;
    });

    newSocket.on('disconnect', (reason) => {
      console.log('🔌 Socket disconnected:', reason);
      setIsConnected(false);
    });

    newSocket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      reconnectAttempts.current++;
    });

    // Partner presence
    newSocket.on('presence:change', ({ userId, status }) => {
      if (user?.partner?.id !== userId) return;
      setPartnerOnline(status === 'online');
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [isAuthenticated, user?.partner?.id]);

  // Send message via socket
  const sendMessage = (data) => {
    return new Promise((resolve, reject) => {
      if (!socket?.connected) {
        reject(new Error('Socket not connected'));
        return;
      }

      socket.emit('message:send', data, (response) => {
        if (response.error) {
          reject(new Error(response.error));
        } else {
          resolve(response);
        }
      });
    });
  };

  // Notify typing
  const startTyping = (conversationId) => {
    socket?.emit('typing:start', { conversationId });
  };

  const stopTyping = (conversationId) => {
    socket?.emit('typing:stop', { conversationId });
  };

  // Subscribe to events
  const on = (event, callback) => {
    socket?.on(event, callback);
    return () => socket?.off(event, callback);
  };

  // Emit event
  const emit = (event, data) => {
    socket?.emit(event, data);
  };

  return (
    <SocketContext.Provider value={{
      socket,
      isConnected,
      partnerOnline,
      sendMessage,
      startTyping,
      stopTyping,
      on,
      emit
    }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
}

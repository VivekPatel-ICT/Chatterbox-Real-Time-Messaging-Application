// chatterbox/frontend/pages/chat.js
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../lib/AuthContext';
import ChatSidebar from '../components/ChatSidebar';
import ChatWindow from '../components/ChatWindow';
import { SocketProvider } from '../lib/SocketContext';

export default function Chat() {
  const { isAuthenticated, loading } = useAuth();
  const [selectedUser, setSelectedUser] = useState(null);
  const router = useRouter();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-sm font-light text-black">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <SocketProvider>
      <div className="h-screen flex bg-white">
        {/* Sidebar */}
        <div className="w-1/3 bg-white border-r border-gray-300">
          <ChatSidebar 
            selectedUser={selectedUser}
            onUserSelect={setSelectedUser}
          />
        </div>
        
        {/* Main Chat Area */}
        <div className="flex-1 bg-white">
          {selectedUser ? (
            <ChatWindow 
              selectedUser={selectedUser}
            />
          ) : (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <h3 className="mt-4 text-sm font-light text-black">No conversation selected</h3>
                <p className="mt-2 text-xs font-light text-gray-600">Choose a user from the sidebar to start chatting</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </SocketProvider>
  );
}
// chatterbox/frontend/components/ChatSidebar.js
import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../lib/AuthContext';
import { useSocket } from '../lib/SocketContext';
import ProfileModal from './ProfileModal'; // NEW: Import modal

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';  // NEW: Absolute URL

export default function ChatSidebar({ selectedUser, onUserSelect }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showProfileModal, setShowProfileModal] = useState(false); // NEW: Modal state
  const { user, logout, updateProfile } = useAuth();
  const { onlineUsers } = useSocket();

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    const url = `${API_URL}/api/chats/users`;  // FIXED: Absolute URL
    console.log('Fetching users from:', url);  // NEW: Log
    try {
      const response = await axios.get(url);
      setUsers(response.data);
    } catch (error) {
      console.error('Failed to fetch users:', error.message, url);  // NEW: Detailed log
    } finally {
      setLoading(false);
    }
  };

  // NEW: Refresh users after profile update (e.g., username change)
  const handleProfileUpdate = (updatedUser) => {
    updateProfile(updatedUser);
    fetchUsers(); // Refresh list
  };

  const isUserOnline = (userId) => {
    return onlineUsers.includes(userId);
  };

  // NEW: Avatar render helper
  const renderAvatar = (usr) => {
    if (usr.avatar_url) {
      return (
        <img
          src={`${API_URL}${usr.avatar_url}`}
          alt={usr.username}
          className={`w-8 h-8 rounded-full object-cover border ${
            selectedUser?.id === usr.id ? 'border-white' : 'border-black'
          }`}
        />
      );
    }
    return (
      <div className={`w-8 h-8 rounded-full flex items-center justify-center border font-light text-xs ${
        selectedUser?.id === usr.id ? 'bg-white text-black border-white' : 'bg-black text-white border-black'
      }`}>
        {usr.username.charAt(0).toUpperCase()}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-sm font-light text-black">Loading users...</div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Header */}
      <div className="p-6 border-b border-gray-300">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-light text-black">ChatterBox</h1>
            <p className="text-xs font-light text-gray-600 mt-1">Welcome, {user.username}</p>
          </div>
          <div className="flex items-center space-x-2">
            {/* NEW: Settings button */}
            <button
              onClick={() => setShowProfileModal(true)}
              className="p-2 hover:bg-gray-100 transition-colors"
              title="Edit Profile"
            >
              <svg className="w-4 h-4 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
            <button
              onClick={logout}
              className="p-2 hover:bg-gray-100 transition-colors"
              title="Logout"
            >
              <svg className="w-4 h-4 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </div>
      {/* Users List */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-4">
          <h2 className="text-xs font-light text-gray-500 uppercase tracking-wider mb-4">
            Users ({users.length})
          </h2>
        
          {users.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm font-light text-gray-500">No other users found</p>
            </div>
          ) : (
            <div className="space-y-2">
              {users.map((chatUser) => (
                <button
                  key={chatUser.id}
                  onClick={() => onUserSelect(chatUser)}
                  className={`w-full p-3 text-left transition-colors ${
                    selectedUser?.id === chatUser.id
                      ? 'bg-black text-white'
                      : 'hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="relative">
                      {renderAvatar(chatUser)}
                      {isUserOnline(chatUser.id) && (
                        <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-400 border border-white rounded-full"></div>
                      )}
                    </div>
                  
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className={`text-sm font-light truncate ${
                          selectedUser?.id === chatUser.id ? 'text-white' : 'text-black'
                        }`}>
                          {chatUser.username}
                        </h3>
                        {isUserOnline(chatUser.id) && (
                          <span className="text-xs text-green-500 font-light">Online</span>
                        )}
                      </div>
                      <p className={`text-xs font-light truncate ${
                        selectedUser?.id === chatUser.id ? 'text-gray-300' : 'text-gray-600'
                      }`}>
                        {chatUser.email}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      {/* NEW: Profile Modal */}
      <ProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        onProfileUpdate={handleProfileUpdate}
      />
    </div>
  );
}
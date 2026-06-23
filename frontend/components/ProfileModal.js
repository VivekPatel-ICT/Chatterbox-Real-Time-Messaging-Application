// chatterbox/frontend/components/ProfileModal.js
import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../lib/AuthContext';
import { useSocket } from '../lib/SocketContext'; // To refresh if needed

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';  // NEW: Absolute URL

export default function ProfileModal({ isOpen, onClose, onProfileUpdate }) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [avatar, setAvatar] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { user, token } = useAuth();
  const { sendMessage } = useSocket(); // Optional future use

  // Load current profile on open
  useEffect(() => {
    if (isOpen) {
      setUsername(user.username || '');
      setEmail(user.email || '');
      setPassword('');
      setAvatar(null);
      setError('');
    }
  }, [isOpen, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const formData = new FormData();
    // FIXED: Always append if non-empty (after trim)
    const trimmedUsername = username.trim();
    if (trimmedUsername && trimmedUsername !== user.username) {
      formData.append('username', trimmedUsername);
    }
    const trimmedEmail = email.trim();
    if (trimmedEmail && trimmedEmail !== user.email) {
      formData.append('email', trimmedEmail);
    }
    const trimmedPassword = password.trim();
    if (trimmedPassword) { // FIXED: Only if non-empty after trim
      formData.append('password', trimmedPassword);
    }
    if (avatar) {
      formData.append('avatar', avatar);
    }
    // If no changes, close gracefully
    if (formData.entries().next().done) {
      onClose();
      return;
    }
    const url = `${API_URL}/api/auth/profile`;  // FIXED: Absolute
    console.log('Updating profile to:', url);  // NEW: Log
    try {
      const response = await axios.patch(url, formData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      onProfileUpdate(response.data);
      onClose();
    } catch (err) {
      console.error('Profile update error:', err);  // NEW: Log
      setError(err.response?.data?.detail || 'Update failed');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-lg max-w-md w-full mx-4">
        <h2 className="text-xl font-light text-black mb-4">Edit Profile</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div className="border border-black bg-white text-black px-3 py-2 text-sm font-light">{error}</div>}
        
          <div>
            <label className="block text-xs font-light text-gray-600 mb-1">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-black text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-light text-gray-600 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-black text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-light text-gray-600 mb-1">New Password (optional)</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-black text-sm"
              placeholder="Leave blank to keep current"
            />
          </div>
          <div>
            <label className="block text-xs font-light text-gray-600 mb-1">Profile Picture (optional)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setAvatar(e.target.files[0])}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-light file:bg-black file:text-white hover:file:bg-white hover:file:text-black"
            />
            {avatar && <p className="text-xs text-gray-500 mt-1">Selected: {avatar.name}</p>}
          </div>
          <div className="flex justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-light text-gray-600 hover:text-black"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-black text-white text-sm font-light rounded-md hover:bg-white hover:text-black border border-black disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
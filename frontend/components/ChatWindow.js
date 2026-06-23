// chatterbox/frontend/components/ChatWindow.js
import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../lib/AuthContext';
import { useSocket } from '../lib/SocketContext';
import Message from './Message';
import MessageInput from './MessageInput';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';  // NEW: Absolute URL

export default function ChatWindow({ selectedUser }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typing, setTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const { user } = useAuth();
  const { sendMessage, onlineUsers } = useSocket();

  useEffect(() => {
    if (selectedUser) {
      fetchMessages();
    }
  }, [selectedUser]);

  useEffect(() => {
    const handleWebSocketMessage = (event) => {
      const msg = event.detail;
      if (msg.type === 'new_message') {
        const data = msg.data;
        if (
          (data.sender_id === selectedUser?.id && data.receiver_id === user.id) ||
          (data.sender_id === user.id && data.receiver_id === selectedUser?.id)
        ) {
          setMessages(prev => [...prev, data]);
        }
      } else if (msg.type === 'typing') {
        if (msg.data.user_id === selectedUser?.id) {
          setTyping(msg.data.is_typing);
          if (msg.data.is_typing) {
            setTimeout(() => setTyping(false), 3000);
          }
        }
      }
    };
    window.addEventListener('websocket_message', handleWebSocketMessage);
    return () => window.removeEventListener('websocket_message', handleWebSocketMessage);
  }, [selectedUser, user]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchMessages = async () => {
    if (!selectedUser) return;
  
    setLoading(true);
    const url = `${API_URL}/api/chats/messages/${selectedUser.id}`;  // FIXED: Absolute URL
    console.log('Fetching messages from:', url);  // NEW: Log URL
    try {
      const response = await axios.get(url);
      setMessages(response.data);
    } catch (error) {
      console.error('Failed to fetch messages:', error.message, error.config?.url);  // NEW: Detailed log
      if (error.code === 'ERR_NETWORK') {
        console.error('Network error: Check if backend is running on http://localhost:8000');
      }
    } finally {
      setLoading(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (content, type = 'text', file = null) => {
    const url = file ? `${API_URL}/api/chats/upload` : `${API_URL}/api/chats/messages`;  // FIXED: Absolute
    console.log('Sending message to:', url);  // NEW: Log
    try {
      let response;
    
      if (file) {  // FIXED: Check for file, not type==='image' — handles all uploads
        const formData = new FormData();
        formData.append('file', file);
        formData.append('receiver_id', selectedUser.id);
      
        response = await axios.post(url, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        response = await axios.post(url, {
          receiver_id: selectedUser.id,
          content: content,
          message_type: 'text'  // FIXED: Always 'text' for non-files
        });
      }
      const newMessage = response.data;
      setMessages(prev => [...prev, newMessage]);
      sendMessage({
        type: 'new_message',
        data: newMessage
      });
    } catch (error) {
      console.error('Failed to send message:', error.message, url);  // NEW: Detailed log
    }
  };

  const handleTyping = (isTyping) => {
    sendMessage({
      type: 'typing',
      data: {
        receiver_id: selectedUser.id,
        is_typing: isTyping
      }
    });
  };

  const isUserOnline = onlineUsers.includes(selectedUser?.id);

  // NEW: Avatar render helper (same as sidebar)
  const renderAvatar = (usr) => {
    if (usr.avatar_url) {
      return (
        <img
          src={`${API_URL}${usr.avatar_url}`}
          alt={usr.username}
          className="w-8 h-8 bg-black rounded-full object-cover"
        />
      );
    }
    return (
      <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center">
        <span className="text-white font-light text-xs">
          {usr.username.charAt(0).toUpperCase()}
        </span>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-sm font-light text-black">Loading messages...</div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Chat Header */}
      <div className="p-6 bg-white border-b border-gray-300">
        <div className="flex items-center space-x-3">
          <div className="relative">
            {renderAvatar(selectedUser)}
            {isUserOnline && (
              <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-400 border border-white rounded-full"></div>
            )}
          </div>
          <div>
            <h2 className="text-lg font-light text-black">
              {selectedUser.username}
            </h2>
            <p className="text-xs font-light text-gray-600">
              {isUserOnline ? 'Online' : 'Offline'}
            </p>
          </div>
        </div>
      </div>
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm font-light text-gray-500">No messages yet. Start the conversation!</p>
          </div>
        ) : (
          <>
            {messages.map((message) => (
              <Message
                key={message.id}
                message={message}
                isOwnMessage={message.sender_id === user.id}
              />
            ))}
          
            {typing && (
              <div className="flex items-center space-x-2 text-gray-500 text-sm font-light">
                <div className="flex space-x-1">
                  <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></div>
                  <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
                <span>{selectedUser.username} is typing...</span>
              </div>
            )}
          
            <div ref={messagesEndRef} />
          </>
        )}
      </div>
      {/* Message Input */}
      <MessageInput
        onSendMessage={handleSendMessage}
        onTyping={handleTyping}
      />
    </div>
  );
}
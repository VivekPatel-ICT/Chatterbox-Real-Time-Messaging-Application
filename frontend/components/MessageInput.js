//  chatterbox/frontend/components/MessageInput.js
// chatterbox/frontend/components/MessageInput.js
import { useState, useRef } from 'react';

export default function MessageInput({ onSendMessage, onTyping }) {
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (message.trim()) {
      onSendMessage(message.trim());
      setMessage('');
      handleTypingStop();
    }
  };

  const handleMessageChange = (e) => {
    setMessage(e.target.value);
    handleTypingStart();
  };

  const handleTypingStart = () => {
    if (!isTyping) {
      setIsTyping(true);
      onTyping(true);
    }
    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    // Set new timeout to stop typing indicator
    typingTimeoutRef.current = setTimeout(() => {
      handleTypingStop();
    }, 2000);
  };

  const handleTypingStop = () => {
    if (isTyping) {
      setIsTyping(false);
      onTyping(false);
    }
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      // FIXED: Accept all files (no type check)
      onSendMessage(null, 'file', file);  // Use 'file' as placeholder; backend maps type
      // Reset input
      e.target.value = '';
    }
  };

  return (
    <div className="p-6 bg-white border-t border-gray-300">
      {/* NEW: Note for folders */}
      <div className="text-xs text-gray-500 mb-2 italic">
        Tip: Zip folders before uploading.
      </div>
      <form onSubmit={handleSubmit} className="flex items-end space-x-3">
        {/* File Upload Button */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="p-2 text-gray-400 hover:text-black transition-colors"
          title="Attach file (any type, max 10MB)"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
          </svg>
        </button>
       
        <input
          ref={fileInputRef}
          type="file"
          accept="*/*"  // FIXED: Accept all files
          onChange={handleFileSelect}
          className="hidden"
        />
        {/* Message Input */}
        <div className="flex-1">
          <textarea
            value={message}
            onChange={handleMessageChange}
            onKeyPress={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            onBlur={handleTypingStop}
            placeholder="Type a message..."
            rows="1"
            className="w-full px-0 py-3 border-0 border-b border-gray-300 bg-transparent text-black placeholder-gray-400 focus:outline-none focus:border-black focus:ring-0 text-sm font-light transition-colors resize-none"
            style={{ minHeight: '44px', maxHeight: '120px' }}
          />
        </div>
        {/* Send Button */}
        <button
          type="submit"
          disabled={!message.trim()}
          className="p-2 bg-black text-white hover:bg-white hover:text-black border border-black focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        </button>
      </form>
    </div>
  );
}
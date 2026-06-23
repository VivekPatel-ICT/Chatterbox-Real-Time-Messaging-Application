// chatterbox/frontend/components/Message.js
// chatterbox/frontend/components/Message.js
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';  // NEW: Absolute URL

export default function Message({ message, isOwnMessage }) {
  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // NEW: Avatar render (small)
  const renderSenderAvatar = () => {
    if (message.sender.avatar_url) {
      return (
        <img
          src={`${API_URL}${message.sender.avatar_url}`}
          alt={message.sender.username}
          className="w-6 h-6 rounded-full object-cover"
        />
      );
    }
    return (
      <div className="w-6 h-6 bg-black rounded-full flex items-center justify-center text-white text-xs font-light">
        {message.sender.username.charAt(0).toUpperCase()}
      </div>
    );
  };

  // NEW: Render based on message_type
  const renderFileContent = () => {
    const fileUrl = `${API_URL}${message.file_url}`;
    const fileName = message.file_name || 'file';  // Fallback

    if (message.message_type === 'image' && message.file_url) {
      return (
        <div className="space-y-2">
          <img
            src={fileUrl}
            alt="Shared image"
            className="max-w-full h-auto cursor-pointer border border-gray-300 rounded"
            onClick={() => window.open(fileUrl, '_blank')}
          />
          <a
            href={fileUrl}
            download={fileName}
            className="text-sm text-blue-500 underline block"
          >
            Download {fileName}
          </a>
        </div>
      );
    } else if (message.message_type === 'video' && message.file_url) {
      return (
        <div className="space-y-2">
          <video controls className="max-w-full h-auto border border-gray-300 rounded">
            <source src={fileUrl} type="video/*" />
            <a href={fileUrl} download={fileName}>Download video: {fileName}</a>
          </video>
        </div>
      );
    } else if (message.message_type === 'audio' && message.file_url) {
      return (
        <div className="space-y-2">
          <audio controls className="w-full">
            <source src={fileUrl} type="audio/*" />
            <a href={fileUrl} download={fileName}>Download audio: {fileName}</a>
          </audio>
        </div>
      );
    } else if (message.file_url) {
      // All other files: Download link
      return (
        <div className="space-y-2">
          <a
            href={fileUrl}
            download={fileName}
            className="text-blue-500 underline text-sm font-medium"
          >
            📎 Download {message.message_type}: {fileName}
          </a>
        </div>
      );
    }
    return null;
  };

  return (
    <div className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}>
      {!isOwnMessage && (
        <div className="flex-shrink-0 mt-1 mr-2">
          {renderSenderAvatar()}
        </div>
      )}
      <div className={`max-w-xs lg:max-w-md px-4 py-3 ${
        isOwnMessage
          ? 'bg-black text-white'
          : 'bg-gray-100 text-black border border-gray-300'
      }`}>
        {/* FIXED: Render file if present, else text */}
        {message.file_url ? renderFileContent() : (
          <p className="break-words font-light">{message.content}</p>
        )}
        <p className={`text-xs mt-2 font-light ${
          isOwnMessage ? 'text-gray-300' : 'text-gray-500'
        }`}>
          {formatTime(message.created_at)}
        </p>
      </div>
      {isOwnMessage && (
        <div className="flex-shrink-0 mt-1 ml-2">
          {renderSenderAvatar()}
        </div>
      )}
    </div>
  );
}
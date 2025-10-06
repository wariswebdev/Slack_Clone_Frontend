/**
 * Example component showing how to use the WebSocket hook with token refresh
 * Replace your existing WebSocket usage with this pattern
 */

import React, { useState, useEffect } from 'react';
import { useWebSocket } from '../hooks/use-websocket';

interface WebSocketExampleProps {
  channelId: string;
}

export function WebSocketExample({ channelId }: WebSocketExampleProps) {
  const [messages, setMessages] = useState<any[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [connectionStatus, setConnectionStatus] = useState('Disconnected');

  const {
    isConnected,
    isConnecting,
    connectionState,
    connect,
    disconnect,
    send,
    error
  } = useWebSocket({
    channelId,
    onMessage: (message) => {
      console.log('📨 Received message:', message);
      setMessages(prev => [...prev, message]);
    },
    onOpen: () => {
      console.log('✅ WebSocket connected');
      setConnectionStatus('Connected');
    },
    onClose: (event) => {
      console.log('🔌 WebSocket closed:', event.code, event.reason);
      setConnectionStatus(`Disconnected (${event.code})`);
    },
    onError: (error) => {
      console.error('❌ WebSocket error:', error);
      setConnectionStatus('Error');
    },
    autoConnect: true // Automatically connect when component mounts
  });

  // Handle sending messages
  const handleSendMessage = () => {
    if (inputMessage.trim() && isConnected) {
      send({
        type: 'send_message',
        data: {
          content: inputMessage.trim(),
          message_type: 'text'
        }
      });
      setInputMessage('');
    }
  };

  // Handle typing indicator
  const handleTyping = (isTyping: boolean) => {
    if (isConnected) {
      send({
        type: 'user_typing',
        data: {
          is_typing: isTyping
        }
      });
    }
  };

  // Connection status display
  const getStatusColor = () => {
    if (isConnected) return 'text-green-500';
    if (isConnecting) return 'text-yellow-500';
    if (error) return 'text-red-500';
    return 'text-gray-500';
  };

  return (
    <div className="p-4 border rounded-lg">
      <div className="mb-4">
        <h3 className="text-lg font-semibold mb-2">WebSocket with Token Refresh</h3>
        
        {/* Connection Status */}
        <div className="flex items-center gap-2 mb-2">
          <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
          <span className={`font-medium ${getStatusColor()}`}>
            {connectionStatus}
          </span>
          {connectionState && (
            <span className="text-sm text-gray-500">
              (State: {connectionState})
            </span>
          )}
        </div>

        {/* Error Display */}
        {error && (
          <div className="text-red-500 text-sm mb-2">
            Error: {error}
          </div>
        )}

        {/* Connection Controls */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={connect}
            disabled={isConnecting || isConnected}
            className="px-3 py-1 bg-blue-500 text-white rounded disabled:bg-gray-300"
          >
            {isConnecting ? 'Connecting...' : 'Connect'}
          </button>
          <button
            onClick={disconnect}
            disabled={!isConnected}
            className="px-3 py-1 bg-red-500 text-white rounded disabled:bg-gray-300"
          >
            Disconnect
          </button>
        </div>
      </div>

      {/* Messages Display */}
      <div className="mb-4">
        <h4 className="font-medium mb-2">Messages ({messages.length})</h4>
        <div className="h-40 overflow-y-auto border rounded p-2 bg-gray-50">
          {messages.length === 0 ? (
            <p className="text-gray-500 text-sm">No messages yet</p>
          ) : (
            messages.map((msg, index) => (
              <div key={index} className="mb-1 text-sm">
                <strong>{msg.type}:</strong> {JSON.stringify(msg.data)}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Message Input */}
      <div className="space-y-2">
        <div className="flex gap-2">
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                handleSendMessage();
              }
            }}
            placeholder="Type a message..."
            className="flex-1 px-3 py-2 border rounded"
            disabled={!isConnected}
          />
          <button
            onClick={handleSendMessage}
            disabled={!isConnected || !inputMessage.trim()}
            className="px-4 py-2 bg-green-500 text-white rounded disabled:bg-gray-300"
          >
            Send
          </button>
        </div>

        {/* Typing Indicator */}
        <div className="flex gap-2">
          <button
            onMouseDown={() => handleTyping(true)}
            onMouseUp={() => handleTyping(false)}
            onMouseLeave={() => handleTyping(false)}
            disabled={!isConnected}
            className="px-3 py-1 bg-yellow-500 text-white rounded disabled:bg-gray-300"
          >
            Typing...
          </button>
        </div>
      </div>

      {/* Debug Info */}
      <div className="mt-4 text-xs text-gray-500">
        <p>Channel ID: {channelId}</p>
        <p>Connected: {isConnected ? 'Yes' : 'No'}</p>
        <p>Connecting: {isConnecting ? 'Yes' : 'No'}</p>
      </div>
    </div>
  );
}


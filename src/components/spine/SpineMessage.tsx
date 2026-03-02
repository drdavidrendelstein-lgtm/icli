import React from 'react';
import ReactMarkdown from 'react-markdown';
import type { SpineMessage as SpineMessageType, Loop, LoopTypeDef } from '../../types';
import { DEFAULT_LOOP_TYPES } from '../../types';

interface FolderPillProps {
  loop: Loop;
  typeDef: LoopTypeDef;
  onClick: () => void;
}

function FolderPill({ loop, typeDef, onClick }: FolderPillProps) {
  const isOpen = loop.status === 'open';
  return (
    <button
      onClick={onClick}
      title={loop.name}
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border transition-all hover:shadow-sm cursor-pointer ${
        isOpen
          ? `${typeDef.colorClass} ${typeDef.bgClass} ${typeDef.borderClass} border`
          : 'text-gray-400 bg-gray-50 border-gray-200'
      }`}
    >
      <span>{isOpen ? '📂' : '📁'}</span>
      <span className="font-mono font-bold">{loop.type}</span>
      <span className="max-w-[120px] truncate">{loop.name}</span>
      {isOpen && <span className="w-1.5 h-1.5 rounded-full bg-green-400 flex-shrink-0" />}
    </button>
  );
}

interface SpineMessageProps {
  message: SpineMessageType;
  loops: Loop[];
  onActivateLoop: (loopId: string) => void;
}

export function SpineMessage({ message, loops, onActivateLoop }: SpineMessageProps) {
  const isUser = message.role === 'user';

  return (
    <div
      className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}
      data-message-id={message.id}
    >
      <div
        className={`relative max-w-[85%] ${
          isUser
            ? 'bg-blue-600 text-white rounded-2xl rounded-tr-sm px-4 py-2.5'
            : 'bg-white border border-gray-100 shadow-sm rounded-2xl rounded-tl-sm px-4 py-3'
        }`}
      >
        {/* Message content — wrapped in data-message-id div for selection detection */}
        <div
          data-message-id={message.id}
          className={`text-sm leading-relaxed select-text ${isUser ? 'text-white' : 'text-gray-800'}`}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div className="prose prose-sm max-w-none prose-p:my-1 prose-headings:my-2 prose-ul:my-1 prose-li:my-0.5">
              <ReactMarkdown>{message.content}</ReactMarkdown>
            </div>
          )}
        </div>

        {/* Timestamp */}
        <p className={`text-xs mt-1 ${isUser ? 'text-blue-200' : 'text-gray-400'}`}>
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>

        {/* Folder markers for associated loops */}
        {loops.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-2 pt-2 border-t border-white/20">
            {loops.map((loop) => {
              const typeDef = DEFAULT_LOOP_TYPES[loop.type] ?? DEFAULT_LOOP_TYPES['Q'];
              return (
                <FolderPill
                  key={loop.id}
                  loop={loop}
                  typeDef={typeDef}
                  onClick={() => onActivateLoop(loop.id)}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function SpineTypingIndicator() {
  return (
    <div className="flex justify-start mb-4">
      <div className="bg-white border border-gray-100 shadow-sm rounded-2xl rounded-tl-sm px-4 py-3">
        <div className="flex gap-1.5 items-center h-4">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

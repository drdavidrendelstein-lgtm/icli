import React, { useRef, useEffect, useState, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import { useICLI } from '../../context/ICLIContext';
import { DEFAULT_LOOP_TYPES } from '../../types';
import { ChatInput } from '../ui/ChatInput';
import { SatisfactionCheck } from './SatisfactionCheck';
import type { SatisfactionResult } from '../../api/claude';

interface LoopChatProps {
  loopId: string;
}

export function LoopChat({ loopId }: LoopChatProps) {
  const { state, sendLoopMessage, closeLoop, confirmCloseLoop, setActiveLoop, renameLoop, retypeLoop } =
    useICLI();

  const loop = state.loops.find((l) => l.id === loopId);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [satisfactionResult, setSatisfactionResult] = useState<SatisfactionResult | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [loop?.messages, state.loopLoading]);

  const handleCloseRequest = useCallback(async () => {
    if (!loop) return;
    setIsClosing(true);
    const result = await closeLoop(loopId);
    setSatisfactionResult(result);
    setIsClosing(false);
  }, [loop, closeLoop, loopId]);

  const handleConfirmClose = useCallback(() => {
    confirmCloseLoop(loopId);
    setSatisfactionResult(null);
  }, [confirmCloseLoop, loopId]);

  const handleContinue = useCallback(() => {
    setSatisfactionResult(null);
  }, []);

  const startEditName = useCallback(() => {
    if (!loop) return;
    setNameInput(loop.name);
    setIsEditingName(true);
  }, [loop]);

  const commitName = useCallback(() => {
    const trimmed = nameInput.trim();
    if (trimmed) renameLoop(loopId, trimmed);
    setIsEditingName(false);
  }, [nameInput, renameLoop, loopId]);

  if (!loop) return null;

  const typeDef = DEFAULT_LOOP_TYPES[loop.type] ?? DEFAULT_LOOP_TYPES['Q'];

  return (
    <div className="flex flex-col h-full relative bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
      {/* Header */}
      <div className={`flex-shrink-0 px-3 py-2.5 border-b border-gray-100 ${typeDef.bgClass}`}>
        <div className="flex items-start justify-between gap-2">
          {/* Left: type + name */}
          <div className="flex items-start gap-2 min-w-0 flex-1">
            {/* Type badge */}
            <TypeSelector
              current={loop.type}
              onChange={(t) => retypeLoop(loopId, t)}
            />

            {/* Name (editable) */}
            <div className="min-w-0 flex-1">
              {isEditingName ? (
                <input
                  autoFocus
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  onBlur={commitName}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitName();
                    if (e.key === 'Escape') setIsEditingName(false);
                  }}
                  className="w-full text-sm font-semibold bg-white/70 border border-white/80 rounded px-1.5 py-0.5 focus:outline-none focus:border-blue-300"
                />
              ) : (
                <button
                  onClick={startEditName}
                  className={`text-sm font-semibold truncate text-left hover:underline ${typeDef.colorClass}`}
                  title="Click to rename"
                >
                  {loop.isLabeling ? (
                    <span className="animate-pulse text-gray-400">Labeling…</span>
                  ) : (
                    loop.name
                  )}
                </button>
              )}

              {/* Trigger text */}
              <p className="text-xs text-gray-500 truncate mt-0.5">
                <span className="font-mono bg-white/60 rounded px-1">"{loop.triggerText}"</span>
              </p>
            </div>
          </div>

          {/* Right: status + close */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                loop.status === 'open'
                  ? 'bg-green-100 text-green-700'
                  : 'bg-gray-100 text-gray-500'
              }`}
            >
              {loop.status === 'open' ? 'Open' : 'Closed'}
            </span>

            {loop.status === 'open' && (
              <button
                onClick={handleCloseRequest}
                disabled={isClosing}
                className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-white/60 text-gray-500 hover:text-gray-700 transition-colors text-lg leading-none"
                title="Close loop"
              >
                ×
              </button>
            )}

            <button
              onClick={() => setActiveLoop(null)}
              className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-white/60 text-gray-400 transition-colors"
              title="Minimize loop"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <path d="M1 5h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-3">
        {loop.messages.length === 0 && !loop.isLabeling && (
          <div className="text-center text-xs text-gray-400 mt-8">
            <p>Loop opened on:</p>
            <p className="font-mono text-gray-600 mt-1">"{loop.triggerText}"</p>
            <p className="mt-3">Ask anything related, or keep exploring.</p>
          </div>
        )}

        {loop.isLabeling && loop.messages.length === 0 && (
          <div className="flex justify-start mt-2">
            <div className="bg-gray-100 rounded-2xl px-3 py-2">
              <div className="flex gap-1 items-center h-4">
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
        )}

        {loop.messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex mb-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                msg.role === 'user'
                  ? `${typeDef.bgClass} ${typeDef.colorClass} rounded-tr-sm`
                  : 'bg-gray-50 text-gray-800 border border-gray-100 rounded-tl-sm'
              }`}
            >
              {msg.role === 'user' ? (
                <p className="whitespace-pre-wrap">{msg.content}</p>
              ) : (
                <div className="prose prose-sm max-w-none prose-p:my-0.5 prose-headings:my-1">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              )}
            </div>
          </div>
        ))}

        {state.loopLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 rounded-2xl px-3 py-2">
              <div className="flex gap-1 items-center h-4">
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
        )}
      </div>

      {/* Input (only if open) */}
      {loop.status === 'open' && (
        <div className="flex-shrink-0">
          <ChatInput
            onSend={(text) => sendLoopMessage(loopId, text)}
            disabled={state.loopLoading || loop.isLabeling}
            placeholder="Continue exploring…"
          />
        </div>
      )}

      {/* Satisfaction overlay */}
      {satisfactionResult && (
        <SatisfactionCheck
          loopName={loop.name}
          result={satisfactionResult}
          onConfirm={handleConfirmClose}
          onContinue={handleContinue}
        />
      )}
    </div>
  );
}

// ─── Type selector dropdown ───────────────────────────────────────────────────

interface TypeSelectorProps {
  current: string;
  onChange: (letter: string) => void;
}

function TypeSelector({ current, onChange }: TypeSelectorProps) {
  const [open, setOpen] = useState(false);
  const { allLoopTypes } = useICLI();
  const typeDef = allLoopTypes[current] ?? DEFAULT_LOOP_TYPES['Q'];

  return (
    <div className="relative flex-shrink-0">
      <button
        onClick={() => setOpen((o) => !o)}
        className={`w-7 h-7 rounded-lg flex items-center justify-center font-mono font-bold text-sm border ${typeDef.colorClass} ${typeDef.bgClass} ${typeDef.borderClass} hover:opacity-80 transition-opacity`}
        title="Change loop type"
      >
        {current}
      </button>

      {open && (
        <div className="absolute top-9 left-0 bg-white rounded-xl shadow-xl border border-gray-200 z-20 overflow-hidden min-w-[180px] max-h-64 overflow-y-auto">
          {Object.values(allLoopTypes).map((t) => (
            <button
              key={t.letter}
              onClick={() => { onChange(t.letter); setOpen(false); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 hover:bg-gray-50 text-left transition-colors ${
                t.letter === current ? 'bg-gray-50' : ''
              }`}
            >
              <span
                className={`w-6 h-6 rounded font-mono font-bold text-xs flex items-center justify-center ${t.colorClass} ${t.bgClass}`}
              >
                {t.letter}
              </span>
              <div>
                <p className="text-xs font-semibold text-gray-700">{t.label}</p>
                <p className="text-xs text-gray-400">{t.description}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
      )}
    </div>
  );
}

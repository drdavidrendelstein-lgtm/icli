import React, { useRef, useEffect, useCallback } from 'react';
import { useICLI } from '../../context/ICLIContext';
import { useTextSelection } from '../../hooks/useTextSelection';
import { SpineMessage, SpineTypingIndicator } from './SpineMessage';
import { ActionMenu } from '../menu/ActionMenu';
import { ChatInput } from '../ui/ChatInput';

export function Spine() {
  const { state, sendSpineMessage, openLoop, setActiveLoop } = useICLI();
  const scrollRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const { selection, clear } = useTextSelection({ containerRef });

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [state.spineMessages, state.spineLoading]);

  const handleOpenLoop = useCallback(() => {
    if (!selection) return;
    openLoop(selection.text, selection.messageId);
    clear();
    window.getSelection()?.removeAllRanges();
  }, [selection, openLoop, clear]);

  const handleCopy = useCallback(() => {
    if (selection) navigator.clipboard.writeText(selection.text).catch(() => {});
  }, [selection]);

  // Map loops to their trigger messages
  const loopsByMessage = new Map<string, typeof state.loops>();
  for (const loop of state.loops) {
    const arr = loopsByMessage.get(loop.triggerMessageId) ?? [];
    arr.push(loop);
    loopsByMessage.set(loop.triggerMessageId, arr);
  }

  return (
    <div className="flex flex-col h-full relative">
      {/* Header */}
      <div className="flex-shrink-0 px-4 py-3 border-b border-gray-100 bg-white/90 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-blue-500" />
          <h2 className="text-sm font-semibold text-gray-700 tracking-wide uppercase">Spine</h2>
          <span className="text-xs text-gray-400 ml-1">main thread</span>
        </div>
        <p className="text-xs text-gray-400 mt-0.5">
          Select any text to open a loop
        </p>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-4"
        onClick={() => {
          // Clear selection if clicking outside of action menu
          if (!window.getSelection()?.toString()) clear();
        }}
      >
        <div ref={containerRef}>
          {state.spineMessages.map((msg) => (
            <SpineMessage
              key={msg.id}
              message={msg}
              loops={loopsByMessage.get(msg.id) ?? []}
              onActivateLoop={setActiveLoop}
            />
          ))}
          {state.spineLoading && <SpineTypingIndicator />}
        </div>
      </div>

      {/* Input */}
      <div className="flex-shrink-0">
        <ChatInput
          onSend={sendSpineMessage}
          disabled={state.spineLoading}
          placeholder="Message the spine…"
        />
      </div>

      {/* Action Menu (portal-like, rendered in spine) */}
      {selection && (
        <ActionMenu
          selection={selection}
          onOpenLoop={handleOpenLoop}
          onCopy={handleCopy}
          onClose={clear}
        />
      )}
    </div>
  );
}

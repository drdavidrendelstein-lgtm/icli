import React, { useEffect, useRef } from 'react';
import type { TextSelection } from '../../types';

interface ActionMenuProps {
  selection: TextSelection;
  onOpenLoop: () => void;
  onCopy: () => void;
  onClose: () => void;
}

export function ActionMenu({ selection, onOpenLoop, onCopy, onClose }: ActionMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  // Position the menu above the selection
  const { rect } = selection;
  const menuWidth = 220;
  const menuHeight = 120;

  let left = rect.left + rect.width / 2 - menuWidth / 2 + window.scrollX;
  let top = rect.top + window.scrollY - menuHeight - 8;

  // Clamp to viewport
  left = Math.max(8, Math.min(left, window.innerWidth - menuWidth - 8));
  if (top < window.scrollY + 8) {
    top = rect.bottom + window.scrollY + 8;
  }

  const isWord = selection.text.trim().split(/\s+/).length === 1;

  return (
    <div
      ref={menuRef}
      style={{ position: 'fixed', left: rect.left + rect.width / 2 - menuWidth / 2, top: rect.top - menuHeight - 8, width: menuWidth, zIndex: 9999 }}
      className="bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden"
      onMouseDown={(e) => e.preventDefault()} // prevent blur/deselect
    >
      {/* Header: selected text preview */}
      <div className="px-3 py-2 bg-gray-50 border-b border-gray-100">
        <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Selected</p>
        <p className="text-xs text-gray-700 truncate font-mono mt-0.5">
          "{selection.text.length > 40 ? selection.text.slice(0, 40) + '…' : selection.text}"
        </p>
      </div>

      {/* Open Loop section */}
      <div className="px-2 py-1.5">
        <p className="text-xs text-gray-400 px-1 mb-1 font-medium uppercase tracking-wide">Open Loop</p>
        <button
          onClick={() => { onOpenLoop(); onClose(); }}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-blue-50 text-left transition-colors group"
        >
          <span className="text-base">🔁</span>
          <div>
            <span className="text-sm font-medium text-gray-800 group-hover:text-blue-700">
              {isWord ? 'Define & Explore' : 'Open Loop'}
            </span>
            <p className="text-xs text-gray-400">
              {isWord ? 'Auto-definition + chat' : 'Branch from this point'}
            </p>
          </div>
        </button>
      </div>

      {/* Divider */}
      <div className="mx-3 border-t border-gray-100" />

      {/* Document utilities */}
      <div className="px-2 py-1.5">
        <p className="text-xs text-gray-400 px-1 mb-1 font-medium uppercase tracking-wide">Utilities</p>
        <button
          onClick={() => { onCopy(); onClose(); }}
          className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-gray-50 text-left transition-colors"
        >
          <span className="text-base">📋</span>
          <span className="text-sm text-gray-700">Copy</span>
        </button>
      </div>
    </div>
  );
}

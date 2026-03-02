import { useState, useEffect, useCallback, useRef } from 'react';
import type { TextSelection } from '../types';

interface UseTextSelectionOptions {
  containerRef: React.RefObject<HTMLElement | null>;
  /** Minimum characters to trigger the menu */
  minLength?: number;
}

export function useTextSelection({ containerRef, minLength = 1 }: UseTextSelectionOptions) {
  const [selection, setSelection] = useState<TextSelection | null>(null);
  const clearTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = useCallback(() => {
    setSelection(null);
    if (clearTimeoutRef.current) clearTimeout(clearTimeoutRef.current);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleMouseUp = (e: MouseEvent) => {
      // Small delay so the browser finishes updating the selection
      clearTimeoutRef.current = setTimeout(() => {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
          setSelection(null);
          return;
        }

        const text = sel.toString().trim();
        if (text.length < minLength) {
          setSelection(null);
          return;
        }

        // Find which message element the selection starts in
        const range = sel.getRangeAt(0);
        const startNode = range.startContainer;
        const msgEl = findParentWithDataAttr(startNode, 'data-message-id');
        if (!msgEl) {
          setSelection(null);
          return;
        }

        const messageId = msgEl.getAttribute('data-message-id') ?? '';
        const rect = range.getBoundingClientRect();

        setSelection({ text, messageId, rect });
      }, 10);
    };

    // Long-press on mobile
    let longPressTimer: ReturnType<typeof setTimeout> | null = null;
    let longPressTarget: Element | null = null;

    const handleTouchStart = (e: TouchEvent) => {
      longPressTarget = e.target as Element;
      longPressTimer = setTimeout(() => {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
        const text = sel.toString().trim();
        if (text.length < minLength) return;

        const range = sel.getRangeAt(0);
        const msgEl = findParentWithDataAttr(range.startContainer, 'data-message-id');
        if (!msgEl) return;

        const rect = range.getBoundingClientRect();
        setSelection({ text, messageId: msgEl.getAttribute('data-message-id') ?? '', rect });
      }, 600);
    };

    const handleTouchEnd = () => {
      if (longPressTimer) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
      }
      longPressTarget = null;
    };

    container.addEventListener('mouseup', handleMouseUp);
    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchend', handleTouchEnd);
    container.addEventListener('touchcancel', handleTouchEnd);

    return () => {
      container.removeEventListener('mouseup', handleMouseUp);
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchend', handleTouchEnd);
      container.removeEventListener('touchcancel', handleTouchEnd);
      if (clearTimeoutRef.current) clearTimeout(clearTimeoutRef.current);
      if (longPressTimer) clearTimeout(longPressTimer);
    };
  }, [containerRef, minLength]);

  return { selection, clear };
}

function findParentWithDataAttr(node: Node | null, attr: string): Element | null {
  let el: Node | null = node;
  while (el) {
    if (el.nodeType === Node.ELEMENT_NODE && (el as Element).hasAttribute(attr)) {
      return el as Element;
    }
    el = el.parentNode;
  }
  return null;
}

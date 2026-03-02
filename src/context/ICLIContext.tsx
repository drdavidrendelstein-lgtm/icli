import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  type ReactNode,
} from 'react';
import { v4 as uuid } from 'uuid';
import type { SpineMessage, Loop, LoopMessage, LoopTypeDef } from '../types';
import { DEFAULT_LOOP_TYPES } from '../types';
import {
  spineChat,
  loopChat,
  labelLoop,
  checkSatisfaction,
  type SatisfactionResult,
} from '../api/claude';

// ─── State ────────────────────────────────────────────────────────────────────

interface ICLIState {
  spineMessages: SpineMessage[];
  loops: Loop[];
  activeLoopId: string | null;
  isCatalogOpen: boolean;
  spineLoading: boolean;
  loopLoading: boolean;
  customLoopTypes: Record<string, LoopTypeDef>;
}

const initialState: ICLIState = {
  spineMessages: [
    {
      id: 'welcome',
      role: 'assistant',
      content:
        "Welcome to **ICLI** — Interactive Cognitive Loop Interface.\n\nConverse normally in this thread (the *spine*). Whenever something sparks a question, task, or idea, **select any text** and choose *Open Loop* from the menu that appears. The loop opens in a parallel chat so you never lose your place.\n\nWhat would you like to explore?",
      timestamp: new Date(),
    },
  ],
  loops: [],
  activeLoopId: null,
  isCatalogOpen: false,
  spineLoading: false,
  loopLoading: false,
  customLoopTypes: {},
};

// ─── Actions ──────────────────────────────────────────────────────────────────

type Action =
  | { type: 'ADD_SPINE_MSG'; msg: SpineMessage }
  | { type: 'SET_SPINE_LOADING'; value: boolean }
  | { type: 'ADD_LOOP'; loop: Loop }
  | { type: 'UPDATE_LOOP'; id: string; patch: Partial<Loop> }
  | { type: 'ADD_LOOP_MSG'; loopId: string; msg: LoopMessage }
  | { type: 'SET_ACTIVE_LOOP'; id: string | null }
  | { type: 'SET_LOOP_LOADING'; value: boolean }
  | { type: 'TOGGLE_CATALOG' }
  | { type: 'SET_CATALOG'; open: boolean }
  | { type: 'ADD_CUSTOM_TYPE'; typeDef: LoopTypeDef }
  | { type: 'REMOVE_CUSTOM_TYPE'; letter: string };

function reducer(state: ICLIState, action: Action): ICLIState {
  switch (action.type) {
    case 'ADD_SPINE_MSG':
      return { ...state, spineMessages: [...state.spineMessages, action.msg] };

    case 'SET_SPINE_LOADING':
      return { ...state, spineLoading: action.value };

    case 'ADD_LOOP':
      return { ...state, loops: [...state.loops, action.loop] };

    case 'UPDATE_LOOP':
      return {
        ...state,
        loops: state.loops.map((l) =>
          l.id === action.id ? { ...l, ...action.patch } : l
        ),
      };

    case 'ADD_LOOP_MSG':
      return {
        ...state,
        loops: state.loops.map((l) =>
          l.id === action.loopId
            ? { ...l, messages: [...l.messages, action.msg] }
            : l
        ),
      };

    case 'SET_ACTIVE_LOOP':
      return { ...state, activeLoopId: action.id };

    case 'SET_LOOP_LOADING':
      return { ...state, loopLoading: action.value };

    case 'TOGGLE_CATALOG':
      return { ...state, isCatalogOpen: !state.isCatalogOpen };

    case 'SET_CATALOG':
      return { ...state, isCatalogOpen: action.open };

    case 'ADD_CUSTOM_TYPE':
      return {
        ...state,
        customLoopTypes: { ...state.customLoopTypes, [action.typeDef.letter]: action.typeDef },
      };

    case 'REMOVE_CUSTOM_TYPE': {
      const next = { ...state.customLoopTypes };
      delete next[action.letter];
      return { ...state, customLoopTypes: next };
    }

    default:
      return state;
  }
}

// ─── Context ──────────────────────────────────────────────────────────────────

interface ICLIContextValue {
  state: ICLIState;
  sendSpineMessage: (text: string) => Promise<void>;
  openLoop: (triggerText: string, triggerMessageId: string) => Promise<void>;
  sendLoopMessage: (loopId: string, text: string) => Promise<void>;
  closeLoop: (loopId: string) => Promise<SatisfactionResult>;
  confirmCloseLoop: (loopId: string) => void;
  setActiveLoop: (id: string | null) => void;
  renameLoop: (id: string, name: string) => void;
  retypeLoop: (id: string, typeLetter: string) => void;
  toggleCatalog: () => void;
  addCustomType: (typeDef: LoopTypeDef) => void;
  removeCustomType: (letter: string) => void;
  allLoopTypes: Record<string, LoopTypeDef>;
}

const ICLIContext = createContext<ICLIContextValue | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────────

export function ICLIProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  // Build a short text summary of the spine for AI context
  const getSpineContext = useCallback(
    (messages: SpineMessage[]): string =>
      messages
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content.slice(0, 300)}`)
        .join('\n\n'),
    []
  );

  const sendSpineMessage = useCallback(
    async (text: string) => {
      const userMsg: SpineMessage = {
        id: uuid(),
        role: 'user',
        content: text,
        timestamp: new Date(),
      };
      dispatch({ type: 'ADD_SPINE_MSG', msg: userMsg });
      dispatch({ type: 'SET_SPINE_LOADING', value: true });

      try {
        const allMessages = [
          ...state.spineMessages.filter((m) => m.id !== 'welcome'),
          userMsg,
        ].map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

        const result = await spineChat(allMessages);
        dispatch({
          type: 'ADD_SPINE_MSG',
          msg: { id: uuid(), role: 'assistant', content: result.content, timestamp: new Date() },
        });
      } catch (err) {
        dispatch({
          type: 'ADD_SPINE_MSG',
          msg: {
            id: uuid(),
            role: 'assistant',
            content: `_(Error: ${err instanceof Error ? err.message : String(err)})_`,
            timestamp: new Date(),
          },
        });
      } finally {
        dispatch({ type: 'SET_SPINE_LOADING', value: false });
      }
    },
    [state.spineMessages]
  );

  const openLoop = useCallback(
    async (triggerText: string, triggerMessageId: string) => {
      const loopId = uuid();
      const newLoop: Loop = {
        id: loopId,
        type: 'Q',
        name: 'Labeling…',
        status: 'open',
        triggerText,
        triggerMessageId,
        messages: [],
        createdAt: new Date(),
        isLabeling: true,
      };

      dispatch({ type: 'ADD_LOOP', loop: newLoop });
      dispatch({ type: 'SET_ACTIVE_LOOP', id: loopId });
      dispatch({ type: 'SET_CATALOG', open: false });

      const spineContext = getSpineContext(state.spineMessages);

      try {
        const label = await labelLoop({ triggerText, spineContext });
        const patch: Partial<Loop> = {
          type: label.type ?? 'Q',
          name: label.name ?? `Loop: ${triggerText.slice(0, 30)}`,
          isLabeling: false,
        };

        if (label.initialMessage) {
          patch.messages = [
            {
              id: uuid(),
              role: 'assistant',
              content: label.initialMessage,
              timestamp: new Date(),
            },
          ];
        }

        dispatch({ type: 'UPDATE_LOOP', id: loopId, patch });
      } catch {
        dispatch({
          type: 'UPDATE_LOOP',
          id: loopId,
          patch: {
            type: 'Q',
            name: `Loop: ${triggerText.slice(0, 30)}`,
            isLabeling: false,
          },
        });
      }
    },
    [state.spineMessages, getSpineContext]
  );

  const sendLoopMessage = useCallback(
    async (loopId: string, text: string) => {
      const loop = state.loops.find((l) => l.id === loopId);
      if (!loop) return;

      const userMsg: LoopMessage = {
        id: uuid(),
        role: 'user',
        content: text,
        timestamp: new Date(),
      };
      dispatch({ type: 'ADD_LOOP_MSG', loopId, msg: userMsg });
      dispatch({ type: 'SET_LOOP_LOADING', value: true });

      try {
        const messages = [...loop.messages, userMsg].map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        }));

        const result = await loopChat({
          messages,
          triggerText: loop.triggerText,
          loopName: loop.name,
          loopType: loop.type,
          spineContext: getSpineContext(state.spineMessages),
        });

        dispatch({
          type: 'ADD_LOOP_MSG',
          loopId,
          msg: { id: uuid(), role: 'assistant', content: result.content, timestamp: new Date() },
        });
      } catch (err) {
        dispatch({
          type: 'ADD_LOOP_MSG',
          loopId,
          msg: {
            id: uuid(),
            role: 'assistant',
            content: `_(Error: ${err instanceof Error ? err.message : String(err)})_`,
            timestamp: new Date(),
          },
        });
      } finally {
        dispatch({ type: 'SET_LOOP_LOADING', value: false });
      }
    },
    [state.loops, state.spineMessages, getSpineContext]
  );

  const closeLoop = useCallback(
    async (loopId: string): Promise<SatisfactionResult> => {
      const loop = state.loops.find((l) => l.id === loopId);
      if (!loop || loop.messages.length === 0) {
        return { likely_satisfied: true, suggestion: null };
      }

      try {
        return await checkSatisfaction({
          loopMessages: loop.messages.map((m) => ({ role: m.role, content: m.content })),
          loopName: loop.name,
        });
      } catch {
        return { likely_satisfied: true, suggestion: null };
      }
    },
    [state.loops]
  );

  const confirmCloseLoop = useCallback(
    (loopId: string) => {
      dispatch({ type: 'UPDATE_LOOP', id: loopId, patch: { status: 'closed' } });
      if (state.activeLoopId === loopId) {
        dispatch({ type: 'SET_ACTIVE_LOOP', id: null });
      }
    },
    [state.activeLoopId]
  );

  const setActiveLoop = useCallback((id: string | null) => {
    dispatch({ type: 'SET_ACTIVE_LOOP', id });
    if (id) dispatch({ type: 'SET_CATALOG', open: false });
  }, []);

  const renameLoop = useCallback((id: string, name: string) => {
    dispatch({ type: 'UPDATE_LOOP', id, patch: { name } });
  }, []);

  const retypeLoop = useCallback((id: string, typeLetter: string) => {
    dispatch({ type: 'UPDATE_LOOP', id, patch: { type: typeLetter } });
  }, []);

  const toggleCatalog = useCallback(() => {
    dispatch({ type: 'TOGGLE_CATALOG' });
  }, []);

  const addCustomType = useCallback((typeDef: LoopTypeDef) => {
    dispatch({ type: 'ADD_CUSTOM_TYPE', typeDef });
  }, []);

  const removeCustomType = useCallback((letter: string) => {
    dispatch({ type: 'REMOVE_CUSTOM_TYPE', letter });
  }, []);

  // Merge default + custom types so components always have a unified map
  const allLoopTypes = { ...DEFAULT_LOOP_TYPES, ...state.customLoopTypes };

  return (
    <ICLIContext.Provider
      value={{
        state,
        sendSpineMessage,
        openLoop,
        sendLoopMessage,
        closeLoop,
        confirmCloseLoop,
        setActiveLoop,
        renameLoop,
        retypeLoop,
        toggleCatalog,
        addCustomType,
        removeCustomType,
        allLoopTypes,
      }}
    >
      {children}
    </ICLIContext.Provider>
  );
}

export function useICLI() {
  const ctx = useContext(ICLIContext);
  if (!ctx) throw new Error('useICLI must be used inside ICLIProvider');
  return ctx;
}

export interface LoopTypeDef {
  letter: string;
  label: string;
  description: string;
  colorClass: string;   // Tailwind text color
  bgClass: string;      // Tailwind background color
  borderClass: string;  // Tailwind border color
}

export const DEFAULT_LOOP_TYPES: Record<string, LoopTypeDef> = {
  T: {
    letter: 'T',
    label: 'Task',
    description: 'Something to do. Action required.',
    colorClass: 'text-amber-700',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-300',
  },
  Q: {
    letter: 'Q',
    label: 'Question',
    description: 'Needs an answer, clarification, or explanation.',
    colorClass: 'text-blue-700',
    bgClass: 'bg-blue-50',
    borderClass: 'border-blue-300',
  },
  I: {
    letter: 'I',
    label: 'Idea',
    description: 'A thought worth capturing.',
    colorClass: 'text-purple-700',
    bgClass: 'bg-purple-50',
    borderClass: 'border-purple-300',
  },
  D: {
    letter: 'D',
    label: 'Decision',
    description: 'Requires judgment and choice.',
    colorClass: 'text-rose-700',
    bgClass: 'bg-rose-50',
    borderClass: 'border-rose-300',
  },
  R: {
    letter: 'R',
    label: 'Reference',
    description: 'Something to look up, read, or explore.',
    colorClass: 'text-emerald-700',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-300',
  },
  B: {
    letter: 'B',
    label: 'Bookmark',
    description: 'Return to this point. No action defined yet.',
    colorClass: 'text-slate-600',
    bgClass: 'bg-slate-50',
    borderClass: 'border-slate-300',
  },
};

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export type SpineMessage = ChatMessage;

export type LoopMessage = ChatMessage;

export interface Loop {
  id: string;
  type: string;           // letter code
  name: string;
  status: 'open' | 'closed';
  triggerText: string;
  triggerMessageId: string;
  messages: LoopMessage[];
  createdAt: Date;
  isLabeling: boolean;    // true while AI is labeling
}

export interface CustomLoopType extends LoopTypeDef {
  isCustom: true;
}

export interface TextSelection {
  text: string;
  messageId: string;
  rect: DOMRect;
}

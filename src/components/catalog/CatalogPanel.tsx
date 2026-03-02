import React, { useState } from 'react';
import { useICLI } from '../../context/ICLIContext';
import { DEFAULT_LOOP_TYPES } from '../../types';
import type { LoopTypeDef } from '../../types';

// Tailwind color pairs available for custom types
const CUSTOM_COLORS: Array<{ label: string; colorClass: string; bgClass: string; borderClass: string }> = [
  { label: 'Teal',   colorClass: 'text-teal-700',   bgClass: 'bg-teal-50',   borderClass: 'border-teal-300' },
  { label: 'Orange', colorClass: 'text-orange-700',  bgClass: 'bg-orange-50', borderClass: 'border-orange-300' },
  { label: 'Pink',   colorClass: 'text-pink-700',    bgClass: 'bg-pink-50',   borderClass: 'border-pink-300' },
  { label: 'Indigo', colorClass: 'text-indigo-700',  bgClass: 'bg-indigo-50', borderClass: 'border-indigo-300' },
  { label: 'Lime',   colorClass: 'text-lime-700',    bgClass: 'bg-lime-50',   borderClass: 'border-lime-300' },
  { label: 'Cyan',   colorClass: 'text-cyan-700',    bgClass: 'bg-cyan-50',   borderClass: 'border-cyan-300' },
];

function AddTypeForm({ onAdd, onCancel, existingLetters }: {
  onAdd: (t: LoopTypeDef) => void;
  onCancel: () => void;
  existingLetters: string[];
}) {
  const [letter, setLetter] = useState('');
  const [label, setLabel] = useState('');
  const [description, setDescription] = useState('');
  const [colorIdx, setColorIdx] = useState(0);
  const [error, setError] = useState('');

  const submit = () => {
    const l = letter.trim().toUpperCase().slice(0, 1);
    const lbl = label.trim();
    if (!l) { setError('Enter a single letter.'); return; }
    if (!lbl) { setError('Enter a label.'); return; }
    if (existingLetters.includes(l)) { setError(`"${l}" is already in use.`); return; }

    const color = CUSTOM_COLORS[colorIdx];
    onAdd({
      letter: l,
      label: lbl,
      description: description.trim() || lbl,
      colorClass: color.colorClass,
      bgClass: color.bgClass,
      borderClass: color.borderClass,
    });
  };

  return (
    <div className="mx-3 my-2 p-3 bg-gray-50 rounded-xl border border-gray-200">
      <p className="text-xs font-semibold text-gray-600 mb-2">New loop type</p>

      <div className="flex gap-2 mb-2">
        <input
          maxLength={1}
          placeholder="A"
          value={letter}
          onChange={(e) => { setLetter(e.target.value.toUpperCase()); setError(''); }}
          className="w-10 text-center font-mono font-bold text-sm border border-gray-200 rounded-lg py-1 focus:outline-none focus:border-blue-300 bg-white"
        />
        <input
          placeholder="Label"
          value={label}
          onChange={(e) => { setLabel(e.target.value); setError(''); }}
          className="flex-1 text-sm border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:border-blue-300 bg-white"
        />
      </div>

      <input
        placeholder="Short description (optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        className="w-full text-xs border border-gray-200 rounded-lg px-2 py-1.5 mb-2 focus:outline-none focus:border-blue-300 bg-white"
      />

      <div className="flex gap-1.5 mb-2">
        {CUSTOM_COLORS.map((c, i) => (
          <button
            key={i}
            onClick={() => setColorIdx(i)}
            title={c.label}
            className={`w-5 h-5 rounded-full border-2 ${c.bgClass} ${
              i === colorIdx ? 'border-gray-600 scale-110' : 'border-transparent'
            } transition-transform`}
          />
        ))}
      </div>

      {error && <p className="text-xs text-red-500 mb-2">{error}</p>}

      <div className="flex gap-2">
        <button
          onClick={submit}
          className="flex-1 py-1 text-xs font-medium bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors"
        >
          Add type
        </button>
        <button
          onClick={onCancel}
          className="flex-1 py-1 text-xs text-gray-500 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

export function CatalogPanel() {
  const { state, setActiveLoop, toggleCatalog, allLoopTypes, addCustomType, removeCustomType } = useICLI();
  const { loops } = state;
  const [showAddForm, setShowAddForm] = useState(false);

  const openLoops = loops.filter((l) => l.status === 'open');
  const closedLoops = loops.filter((l) => l.status === 'closed');
  const customTypes = Object.values(state.customLoopTypes);
  const existingLetters = Object.keys(allLoopTypes);

  return (
    <div className="flex flex-col h-full bg-white border-r border-gray-100">
      {/* Header */}
      <div className="flex-shrink-0 px-4 py-3 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-gray-400" />
            <h2 className="text-sm font-semibold text-gray-700 tracking-wide uppercase">Loops</h2>
          </div>
          <button
            onClick={toggleCatalog}
            className="lg:hidden text-gray-400 hover:text-gray-600 text-xl leading-none"
          >
            ×
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-0.5">
          {openLoops.length} open · {closedLoops.length} closed
        </p>
      </div>

      {/* Legend + custom type creation */}
      <div className="flex-shrink-0 px-3 py-2.5 border-b border-gray-50 bg-gray-50/50">
        <div className="flex items-center justify-between mb-1.5">
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Legend</p>
          {!showAddForm && (
            <button
              onClick={() => setShowAddForm(true)}
              className="text-xs text-blue-500 hover:text-blue-700 font-medium"
            >
              + Custom
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-x-2 gap-y-1">
          {Object.values(DEFAULT_LOOP_TYPES).map((t) => (
            <div key={t.letter} className="flex items-center gap-1.5">
              <span
                className={`w-5 h-5 rounded text-xs font-mono font-bold flex items-center justify-center flex-shrink-0 ${t.colorClass} ${t.bgClass}`}
              >
                {t.letter}
              </span>
              <span className="text-xs text-gray-500">{t.label}</span>
            </div>
          ))}
          {customTypes.map((t) => (
            <div key={t.letter} className="flex items-center gap-1.5 group">
              <span
                className={`w-5 h-5 rounded text-xs font-mono font-bold flex items-center justify-center flex-shrink-0 ${t.colorClass} ${t.bgClass}`}
              >
                {t.letter}
              </span>
              <span className="text-xs text-gray-500 flex-1 truncate">{t.label}</span>
              <button
                onClick={() => removeCustomType(t.letter)}
                className="text-gray-300 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity text-xs"
                title={`Remove ${t.label}`}
              >
                ×
              </button>
            </div>
          ))}
        </div>

        {showAddForm && (
          <div className="-mx-3 mt-2">
            <AddTypeForm
              onAdd={(t) => { addCustomType(t); setShowAddForm(false); }}
              onCancel={() => setShowAddForm(false)}
              existingLetters={existingLetters}
            />
          </div>
        )}
      </div>

      {/* Loop list */}
      <div className="flex-1 overflow-y-auto">
        {loops.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-2xl mb-2">🔁</p>
            <p className="text-xs text-gray-400">No loops yet.</p>
            <p className="text-xs text-gray-400 mt-1">Select text in the spine to open one.</p>
          </div>
        ) : (
          <>
            {openLoops.length > 0 && (
              <div className="py-2">
                <p className="px-4 py-1 text-xs text-gray-400 font-medium uppercase tracking-wide">
                  Open ({openLoops.length})
                </p>
                {openLoops.map((loop) => (
                  <LoopEntry
                    key={loop.id}
                    loop={loop}
                    typeDef={allLoopTypes[loop.type] ?? DEFAULT_LOOP_TYPES['Q']}
                    isActive={state.activeLoopId === loop.id}
                    onClick={() => setActiveLoop(loop.id)}
                  />
                ))}
              </div>
            )}

            {closedLoops.length > 0 && (
              <div className="py-2 border-t border-gray-50">
                <p className="px-4 py-1 text-xs text-gray-400 font-medium uppercase tracking-wide">
                  Closed ({closedLoops.length})
                </p>
                {closedLoops.map((loop) => (
                  <LoopEntry
                    key={loop.id}
                    loop={loop}
                    typeDef={allLoopTypes[loop.type] ?? DEFAULT_LOOP_TYPES['Q']}
                    isActive={state.activeLoopId === loop.id}
                    onClick={() => setActiveLoop(loop.id)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

interface LoopEntryProps {
  loop: {
    id: string;
    type: string;
    name: string;
    status: 'open' | 'closed';
    triggerText: string;
    isLabeling: boolean;
    messages: unknown[];
  };
  typeDef: LoopTypeDef;
  isActive: boolean;
  onClick: () => void;
}

function LoopEntry({ loop, typeDef, isActive, onClick }: LoopEntryProps) {
  const isOpen = loop.status === 'open';

  return (
    <button
      onClick={onClick}
      className={`w-full flex items-start gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-gray-50 ${
        isActive ? 'bg-blue-50 border-r-2 border-blue-400' : ''
      }`}
    >
      <div
        className={`flex-shrink-0 w-6 h-6 rounded text-xs font-mono font-bold flex items-center justify-center mt-0.5 ${
          isOpen ? `${typeDef.colorClass} ${typeDef.bgClass}` : 'text-gray-400 bg-gray-100'
        }`}
      >
        {loop.isLabeling ? '…' : loop.type}
      </div>

      <div className="min-w-0 flex-1">
        <p
          className={`text-xs font-medium truncate ${
            isOpen ? 'text-gray-800' : 'text-gray-400 line-through'
          }`}
        >
          {loop.isLabeling ? (
            <span className="animate-pulse text-gray-400">Labeling…</span>
          ) : (
            loop.name
          )}
        </p>
        <p className="text-xs text-gray-400 truncate mt-0.5 font-mono">"{loop.triggerText}"</p>
      </div>

      <div className="flex-shrink-0 mt-1.5">
        {isOpen ? (
          <span className="w-2 h-2 rounded-full bg-green-400 block" />
        ) : (
          <span className="text-gray-300 text-xs">✓</span>
        )}
      </div>
    </button>
  );
}

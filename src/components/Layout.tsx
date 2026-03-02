import React from 'react';
import { useICLI } from '../context/ICLIContext';
import { Spine } from './spine/Spine';
import { LoopChat } from './loop/LoopChat';
import { CatalogPanel } from './catalog/CatalogPanel';

export function Layout() {
  const { state, toggleCatalog, setActiveLoop } = useICLI();
  const { activeLoopId, isCatalogOpen, loops } = state;

  const activeLoop = activeLoopId ? loops.find((l) => l.id === activeLoopId) : null;
  const openLoopCount = loops.filter((l) => l.status === 'open').length;

  return (
    <div className="h-screen flex flex-col bg-gray-50 overflow-hidden">
      {/* Top bar */}
      <header className="flex-shrink-0 h-12 bg-white border-b border-gray-200 flex items-center px-4 gap-3 z-10">
        {/* Catalog toggle */}
        <button
          onClick={toggleCatalog}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            isCatalogOpen
              ? 'bg-gray-100 text-gray-700'
              : 'text-gray-500 hover:bg-gray-50 hover:text-gray-700'
          }`}
        >
          <span>≡</span>
          <span>Loops</span>
          {openLoopCount > 0 && (
            <span className="w-4 h-4 rounded-full bg-green-500 text-white text-xs flex items-center justify-center">
              {openLoopCount}
            </span>
          )}
        </button>

        {/* Logo / title */}
        <div className="flex-1 flex items-center justify-center">
          <span className="text-sm font-semibold text-gray-400 tracking-widest uppercase select-none">
            ICLI
          </span>
        </div>

        {/* Active loop quick-return on mobile */}
        {activeLoop && (
          <button
            onClick={() => setActiveLoop(null)}
            className="lg:hidden flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 transition-colors"
          >
            <span>←</span>
            <span>Spine</span>
          </button>
        )}
      </header>

      {/* Main body */}
      <div className="flex-1 flex overflow-hidden">
        {/* ── Catalog panel ── */}
        {/* Desktop: always-visible sidebar */}
        <div
          className={`hidden lg:flex flex-col transition-all duration-200 ${
            isCatalogOpen ? 'w-64' : 'w-0'
          } overflow-hidden border-r border-gray-100`}
        >
          {isCatalogOpen && (
            <div className="w-64 h-full">
              <CatalogPanel />
            </div>
          )}
        </div>

        {/* Mobile: overlay panel */}
        {isCatalogOpen && (
          <div className="lg:hidden absolute inset-0 z-20 flex">
            <div className="w-72 max-w-[85vw] h-full shadow-2xl">
              <CatalogPanel />
            </div>
            <div
              className="flex-1 bg-black/30"
              onClick={toggleCatalog}
            />
          </div>
        )}

        {/* ── Spine ── */}
        {/* Desktop: always visible center column */}
        <div
          className={`hidden lg:flex flex-col flex-1 min-w-0 transition-all ${
            activeLoop ? 'border-r border-gray-100' : ''
          }`}
        >
          <Spine />
        </div>

        {/* Mobile: spine shown when no active loop */}
        <div
          className={`lg:hidden flex-col flex-1 min-w-0 ${
            activeLoop ? 'hidden' : 'flex'
          }`}
        >
          <Spine />
        </div>

        {/* ── Loop chat ── */}
        {/* Desktop: right panel when loop is active */}
        {activeLoop && (
          <div className="hidden lg:flex flex-col w-[380px] flex-shrink-0 p-2">
            <LoopChat key={activeLoop.id} loopId={activeLoop.id} />
          </div>
        )}

        {/* Mobile: full screen when loop is active */}
        {activeLoop && (
          <div className="lg:hidden flex flex-col flex-1 min-w-0 p-2">
            <LoopChat key={activeLoop.id} loopId={activeLoop.id} />
          </div>
        )}
      </div>
    </div>
  );
}

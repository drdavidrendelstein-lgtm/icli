import React from 'react';
import type { SatisfactionResult } from '../../api/claude';

interface SatisfactionCheckProps {
  loopName: string;
  result: SatisfactionResult;
  onConfirm: () => void;
  onContinue: () => void;
}

export function SatisfactionCheck({
  loopName,
  result,
  onConfirm,
  onContinue,
}: SatisfactionCheckProps) {
  return (
    <div className="absolute inset-0 bg-white/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 z-10 rounded-xl">
      <div className="text-center max-w-xs">
        <div className="text-3xl mb-3">{result.likely_satisfied ? '✓' : '🤔'}</div>
        <h3 className="text-sm font-semibold text-gray-800 mb-1">Does that cover it?</h3>
        <p className="text-xs text-gray-500 mb-1">
          <span className="font-medium text-gray-700">{loopName}</span>
        </p>

        {result.suggestion && (
          <p className="text-xs text-blue-600 bg-blue-50 rounded-lg px-3 py-2 mb-4">
            {result.suggestion}
          </p>
        )}

        <div className="flex gap-2 mt-4">
          <button
            onClick={onContinue}
            className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Keep going
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 px-3 py-2 rounded-xl bg-gray-800 text-white text-sm hover:bg-gray-700 transition-colors"
          >
            Close loop
          </button>
        </div>
      </div>
    </div>
  );
}

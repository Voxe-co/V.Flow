import React, { useState } from 'react';
import { BubbleState } from '../types';
import { Mic, Sparkles, Check, AlertCircle, Volume2, X } from 'lucide-react';

interface FloatingBubbleProps {
  state: BubbleState;
  onClick: () => void;
  onClose?: () => void;
  darkMode?: boolean;
}

export const FloatingBubble: React.FC<FloatingBubbleProps> = ({
  state,
  onClick,
  darkMode = true,
}) => {
  const [position, setPosition] = useState({ x: window.innerWidth - 90, y: window.innerHeight - 120 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragOffset({
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPosition({
      x: Math.max(20, Math.min(window.innerWidth - 80, e.clientX - dragOffset.x)),
      y: Math.max(20, Math.min(window.innerHeight - 80, e.clientY - dragOffset.y)),
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  return (
    <div
      style={{ left: `${position.x}px`, top: `${position.y}px` }}
      className="fixed z-50 select-none cursor-pointer group"
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Tooltip / Hint on hover */}
      <div className="absolute -top-9 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-[#17171F] text-white text-[11px] px-2.5 py-1 rounded-md shadow-lg border border-[#20202A] whitespace-nowrap pointer-events-none">
        {state === 'idle' && 'Tap to dictate (FLOW)'}
        {state === 'listening' && 'Listening... Tap to stop'}
        {state === 'processing' && 'AI cleaning text...'}
        {state === 'success' && 'Text inserted successfully!'}
        {state === 'error' && 'Error recording. Tap to retry.'}
      </div>

      {/* Bubble Container */}
      <div
        onMouseDown={handleMouseDown}
        onClick={onClick}
        className={`relative w-16 h-16 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 transform active:scale-95 ${
          state === 'listening'
            ? 'bg-[#FF5C78] shadow-[#FF5C78]/50 animate-pulse ring-4 ring-[#FF5C78]/30'
            : state === 'processing'
            ? 'bg-gradient-to-tr from-[#6C5CE7] to-[#8B7CFF] shadow-[#6C5CE7]/50 animate-spin'
            : state === 'success'
            ? 'bg-[#35C98A] shadow-[#35C98A]/50'
            : state === 'error'
            ? 'bg-[#FF5C78] shadow-[#FF5C78]/50'
            : 'bg-gradient-to-tr from-[#6C5CE7] to-[#8B7CFF] hover:scale-105 shadow-[#6C5CE7]/40'
        }`}
      >
        {/* Inner Icon */}
        <div className="text-white flex items-center justify-center">
          {state === 'idle' && <Mic className="w-7 h-7" />}
          {state === 'listening' && (
            <div className="flex items-center gap-0.5">
              <span className="w-1 h-5 bg-white rounded-full animate-bounce"></span>
              <span className="w-1 h-7 bg-white rounded-full animate-bounce delay-75"></span>
              <span className="w-1 h-4 bg-white rounded-full animate-bounce delay-150"></span>
            </div>
          )}
          {state === 'processing' && <Sparkles className="w-6 h-6 animate-pulse" />}
          {state === 'success' && <Check className="w-7 h-7" />}
          {state === 'error' && <AlertCircle className="w-7 h-7" />}
        </div>

        {/* Outer glowing aura ring when listening */}
        {state === 'listening' && (
          <span className="absolute inset-0 rounded-full border-2 border-white/60 animate-ping pointer-events-none"></span>
        )}
      </div>
    </div>
  );
};

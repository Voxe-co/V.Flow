import React, { useState } from 'react';
import { ActiveTab, DictationRecord, UserSettings } from '../types';
import { NativeSystemStatus } from '../native/flowBridge';
import {
  ArrowRight,
  Check,
  ChevronRight,
  Copy,
  Layers,
  Mic,
  Power,
  ShieldCheck,
} from 'lucide-react';

interface DashboardViewProps {
  settings: UserSettings;
  history: DictationRecord[];
  nativeStatus: NativeSystemStatus;
  onRefreshNativeStatus: () => void;
  onToggleSystemBubble: () => Promise<void>;
  onRequestMic: () => Promise<void>;
  onRequestOverlay: () => Promise<void>;
  onOpenAccessibility: () => Promise<void>;
  onOpenDictation: () => void;
  onNavigate: (tab: ActiveTab) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  settings,
  history,
  nativeStatus,
  onToggleSystemBubble,
  onRequestMic,
  onRequestOverlay,
  onOpenAccessibility,
  onOpenDictation,
  onNavigate,
}) => {
  const [liveTestText, setLiveTestText] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toggleBusy, setToggleBusy] = useState(false);

  const totalWords = history.reduce((acc, curr) => acc + (curr.wordCount || 0), 0);
  const minutesSaved = Math.max(0, Math.round((totalWords / 40) * 0.7));

  const bubbleActive = nativeStatus.isNativeAndroid
    ? nativeStatus.bubbleRunning
    : !settings.snoozed;

  const allAndroidPermissionsReady =
    nativeStatus.microphoneGranted &&
    nativeStatus.overlayGranted &&
    nativeStatus.accessibilityEnabled;

  const handleToggle = async () => {
    setToggleBusy(true);
    try {
      await onToggleSystemBubble();
    } finally {
      setToggleBusy(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 py-5 space-y-6">
      {/* Primary Control: Floating Bubble Everywhere */}
      <section className="rounded-2xl border border-slate-200 dark:border-[#22222E] bg-white dark:bg-[#15151E] p-5 md:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              Speak naturally. Inject anywhere.
            </h1>
            <p className="text-sm text-slate-500 dark:text-[#A3A3B2]">
              {nativeStatus.isNativeAndroid
                ? 'Keep the floating FLOW pill active above WhatsApp, Instagram, Gmail, Chrome, and ChatGPT.'
                : 'Tap any text box below, tap the floating FLOW pill, speak naturally, and watch it inject cleanly.'}
            </p>
          </div>

          <button
            onClick={handleToggle}
            disabled={toggleBusy}
            className={`min-h-[48px] px-5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-all active:scale-[0.98] ${
              bubbleActive
                ? 'bg-[#35C98A] text-[#082217] hover:bg-[#2EB87D]'
                : 'bg-[#6C5CE7] text-white hover:bg-[#5E4EDB]'
            }`}
          >
            <Power className="w-4 h-4" />
            <span>
              {toggleBusy
                ? 'Updating…'
                : bubbleActive
                ? 'Floating Bubble On'
                : 'Turn On Floating Bubble'}
            </span>
          </button>
        </div>

        {/* Real Android System Setup Checklist (shown prominently on Android APK, helpful reference on web) */}
        <div className="border-t border-slate-100 dark:border-[#22222E] pt-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#A3A3B2] pb-2">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {nativeStatus.isNativeAndroid ? 'Android System Permissions' : 'Voice Setup'}
            </span>
            <span>
              {allAndroidPermissionsReady ? 'All ready for auto-inject' : 'Required for outside-app injection'}
            </span>
          </div>

          {/* 1. Microphone */}
          <div className="min-h-[52px] flex items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-[#1E1E28]">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#1E1E29] text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
                <Mic className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  Microphone Access
                </div>
                <div className="text-xs text-slate-500 dark:text-[#A3A3B2] truncate">
                  Captures your voice only when you tap the bubble
                </div>
              </div>
            </div>
            {nativeStatus.microphoneGranted ? (
              <span className="text-xs font-semibold text-[#35C98A] flex items-center gap-1 shrink-0">
                <Check className="w-4 h-4" /> Allowed
              </span>
            ) : (
              <button
                onClick={onRequestMic}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#6C5CE7]/15 text-[#6C5CE7] dark:text-[#A79BFF] text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-[#6C5CE7]/25 transition-colors"
              >
                Allow
              </button>
            )}
          </div>

          {/* 2. Display Over Other Apps */}
          {nativeStatus.isNativeAndroid && (
            <div className="min-h-[52px] flex items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-[#1E1E28]">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#1E1E29] text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    Display Over Other Apps
                  </div>
                  <div className="text-xs text-slate-500 dark:text-[#A3A3B2] truncate">
                    Floats the FLOW pill above WhatsApp, Gmail, Instagram
                  </div>
                </div>
              </div>
              {nativeStatus.overlayGranted ? (
                <span className="text-xs font-semibold text-[#35C98A] flex items-center gap-1 shrink-0">
                  <Check className="w-4 h-4" /> Allowed
                </span>
              ) : (
                <button
                  onClick={onRequestOverlay}
                  className="min-h-[38px] px-3.5 rounded-xl bg-[#6C5CE7]/15 text-[#6C5CE7] dark:text-[#A79BFF] text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1"
                >
                  Enable <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* 3. Accessibility Auto-Inject */}
          {nativeStatus.isNativeAndroid && (
            <div className="min-h-[52px] flex items-center justify-between gap-3 py-2">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#1E1E29] text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    Auto-Inject Accessibility
                  </div>
                  <div className="text-xs text-slate-500 dark:text-[#A3A3B2] truncate">
                    Inserts polished text directly into focused fields
                  </div>
                </div>
              </div>
              {nativeStatus.accessibilityEnabled ? (
                <span className="text-xs font-semibold text-[#35C98A] flex items-center gap-1 shrink-0">
                  <Check className="w-4 h-4" /> Active
                </span>
              ) : (
                <button
                  onClick={onOpenAccessibility}
                  className="min-h-[38px] px-3.5 rounded-xl bg-[#6C5CE7]/15 text-[#6C5CE7] dark:text-[#A79BFF] text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1"
                >
                  Enable <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Live Voice Injection Test Pad */}
      <section className="rounded-2xl border border-slate-200 dark:border-[#22222E] bg-white dark:bg-[#15151E] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Live Injection Pad
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#A3A3B2]">
              Tap inside this box, then tap the floating FLOW pill to speak and auto-inject.
            </p>
          </div>
          {liveTestText && (
            <button
              onClick={() => setLiveTestText('')}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-[#A3A3B2] dark:hover:text-white px-2 py-1"
            >
              Clear
            </button>
          )}
        </div>

        <textarea
          rows={3}
          data-flow-app="Quick Pad"
          value={liveTestText}
          onChange={(e) => setLiveTestText(e.target.value)}
          placeholder="Tap here to focus cursor, then tap the floating FLOW pill to dictate…"
          className="w-full rounded-xl border border-slate-200 dark:border-[#252532] bg-slate-50 dark:bg-[#0E0E15] px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#6C5CE7] resize-none"
        />

        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#A3A3B2]">
          <span>
            {settings.preferredLanguage} · {settings.cleanupIntensity} · {settings.preferredStyle}
          </span>
          <button
            onClick={onOpenDictation}
            className="text-[#6C5CE7] dark:text-[#8B7CFF] font-semibold hover:underline"
          >
            Full Dictation Sheet
          </button>
        </div>
      </section>

      {/* Compact Usage Summary */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 dark:border-[#22222E] bg-white dark:bg-[#15151E] p-4">
          <div className="text-xs text-slate-500 dark:text-[#A3A3B2]">Words Dictated</div>
          <div className="text-2xl font-bold tabular-nums mt-1 text-slate-900 dark:text-white">
            {totalWords.toLocaleString()}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-[#22222E] bg-white dark:bg-[#15151E] p-4">
          <div className="text-xs text-slate-500 dark:text-[#A3A3B2]">Est. Time Saved</div>
          <div className="text-2xl font-bold tabular-nums mt-1 text-slate-900 dark:text-white">
            {minutesSaved} min
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-[#22222E] bg-white dark:bg-[#15151E] p-4">
          <div className="text-xs text-slate-500 dark:text-[#A3A3B2]">Sessions</div>
          <div className="text-2xl font-bold tabular-nums mt-1 text-slate-900 dark:text-white">
            {history.length}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-[#22222E] bg-white dark:bg-[#15151E] p-4">
          <div className="text-xs text-slate-500 dark:text-[#A3A3B2]">Cleanup Mode</div>
          <div className="text-lg font-bold mt-1.5 text-slate-900 dark:text-white truncate">
            {settings.cleanupIntensity}
          </div>
        </div>
      </section>

      {/* Recent Dictations */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Recent Dictations</h2>
          <button
            onClick={() => onNavigate('history')}
            className="text-xs font-semibold text-[#6C5CE7] dark:text-[#8B7CFF] flex items-center gap-1"
          >
            <span>View all</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {history.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-[#252532] p-8 text-center">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              No dictations yet
            </p>
            <p className="text-xs text-slate-500 dark:text-[#A3A3B2] mt-1">
              Tap the floating FLOW pill to record your first voice note.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-[#20202A] rounded-2xl border border-slate-200 dark:border-[#22222E] bg-white dark:bg-[#15151E] overflow-hidden">
            {history.slice(0, 4).map((record) => (
              <div key={record.id} className="p-4 flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1.5">
                  <p className="text-sm font-medium text-slate-900 dark:text-white leading-relaxed line-clamp-2">
                    {record.finalText}
                  </p>
                  <div className="flex items-center flex-wrap gap-1.5 text-xs text-slate-500 dark:text-[#A3A3B2] tabular-nums">
                    <span>{record.appSource || 'FLOW'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{record.language}</span>
                    <span aria-hidden="true">·</span>
                    <span>{record.wordCount} words</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {new Date(record.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => handleCopy(record.finalText, record.id)}
                  aria-label="Copy dictation"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 dark:text-[#A3A3B2] hover:bg-slate-100 dark:hover:bg-[#20202A] shrink-0"
                >
                  {copiedId === record.id ? (
                    <Check className="w-4 h-4 text-[#35C98A]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

import React from 'react';
import { DictationRecord, UserSettings } from '../types';
import { Sparkles, Mic, Clock, FileText, Zap, ArrowRight, ShieldCheck, Smartphone, Copy, Check } from 'lucide-react';

interface DashboardViewProps {
  settings: UserSettings;
  history: DictationRecord[];
  onOpenDictation: () => void;
  onNavigate: (tab: any) => void;
  darkMode: boolean;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  settings,
  history,
  onOpenDictation,
  onNavigate,
  darkMode,
}) => {
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const totalWords = history.reduce((acc, curr) => acc + (curr.wordCount || 0), 0);
  const totalSessions = history.length;
  // Estimated typing speed: 40 WPM, voice speed 120 WPM. Time saved estimate:
  const minutesSaved = Math.round((totalWords / 40) * 0.7);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className={`p-8 space-y-8 overflow-y-auto max-w-6xl mx-auto ${darkMode ? 'text-white' : 'text-slate-900'}`}>
      {/* Welcome Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#6C5CE7] via-[#8B7CFF] to-[#6C5CE7] p-8 text-white shadow-2xl">
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI-Powered Natural Voice Typing</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
            Think naturally. Speak freely. Let FLOW write perfectly.
          </h1>
          <p className="text-white/80 text-sm md:text-base leading-relaxed">
            Convert your speech into clean, grammatically correct, properly formatted text instantly across WhatsApp, Gmail, Google Docs, and any application.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              onClick={onOpenDictation}
              className="px-6 py-3 bg-white text-[#6C5CE7] font-semibold rounded-xl shadow-lg hover:bg-slate-100 transition-all flex items-center gap-2"
            >
              <Mic className="w-5 h-5 animate-pulse text-[#6C5CE7]" />
              <span>Start Voice Dictation</span>
            </button>
            <button
              onClick={() => onNavigate('sandbox')}
              className="px-5 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-md text-white font-medium rounded-xl border border-white/20 transition-all flex items-center gap-2"
            >
              <Smartphone className="w-4 h-4" />
              <span>Test App Sandbox</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`p-5 rounded-2xl border ${darkMode ? 'bg-[#17171F] border-[#20202A]' : 'bg-white border-slate-200 shadow-sm'}`}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-slate-400">Total Words Dictated</span>
            <div className="p-2 rounded-xl bg-[#6C5CE7]/10 text-[#6C5CE7]">
              <FileText className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold">{totalWords.toLocaleString()}</div>
          <p className="text-xs text-slate-400 mt-1">Across {totalSessions} dictation sessions</p>
        </div>

        <div className={`p-5 rounded-2xl border ${darkMode ? 'bg-[#17171F] border-[#20202A]' : 'bg-white border-slate-200 shadow-sm'}`}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-slate-400">Est. Time Saved</span>
            <div className="p-2 rounded-xl bg-[#35C98A]/10 text-[#35C98A]">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold">{minutesSaved} mins</div>
          <p className="text-xs text-slate-400 mt-1">Based on average typing speeds</p>
        </div>

        <div className={`p-5 rounded-2xl border ${darkMode ? 'bg-[#17171F] border-[#20202A]' : 'bg-white border-slate-200 shadow-sm'}`}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-slate-400">Active Language</span>
            <div className="p-2 rounded-xl bg-[#8B7CFF]/10 text-[#8B7CFF]">
              <Zap className="w-5 h-5" />
            </div>
          </div>
          <div className="text-lg font-bold truncate">{settings.preferredLanguage}</div>
          <p className="text-xs text-slate-400 mt-1">Script: {settings.outputScript}</p>
        </div>

        <div className={`p-5 rounded-2xl border ${darkMode ? 'bg-[#17171F] border-[#20202A]' : 'bg-white border-slate-200 shadow-sm'}`}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-slate-400">AI Cleanup Engine</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="text-lg font-bold">{settings.cleanupIntensity}</div>
          <p className="text-xs text-slate-400 mt-1">Style: {settings.preferredStyle}</p>
        </div>
      </div>

      {/* Recent Dictations Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold tracking-tight">Recent Dictations</h2>
          <button
            onClick={() => onNavigate('history')}
            className="text-sm font-medium text-[#8B7CFF] hover:underline flex items-center gap-1"
          >
            <span>View All</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {history.slice(0, 4).map((record) => (
            <div
              key={record.id}
              className={`p-5 rounded-2xl border transition-all ${
                darkMode ? 'bg-[#17171F] border-[#20202A] hover:border-[#6C5CE7]/50' : 'bg-white border-slate-200 hover:border-[#6C5CE7]/50 shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#6C5CE7]/20 text-[#8B7CFF]">
                    {record.language}
                  </span>
                  {record.appSource && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-500/20 text-slate-300">
                      {record.appSource}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span>{record.wordCount} words</span>
                  <button
                    onClick={() => handleCopy(record.finalText, record.id)}
                    className={`p-1.5 rounded-lg transition-colors ${
                      copiedId === record.id ? 'bg-[#35C98A] text-white' : darkMode ? 'hover:bg-[#20202A] text-slate-400' : 'hover:bg-slate-100 text-slate-600'
                    }`}
                    title="Copy text"
                  >
                    {copiedId === record.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <p className="text-sm font-medium line-clamp-3 leading-relaxed mb-3">
                "{record.finalText}"
              </p>
              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-inherit">
                <span>{new Date(record.createdAt).toLocaleDateString()} at {new Date(record.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                <span className="text-slate-400 italic">Style: {record.styleUsed || settings.preferredStyle}</span>
              </div>
            </div>
          ))}
          {history.length === 0 && (
            <div className="col-span-2 text-center py-12 text-slate-400 border border-dashed rounded-2xl border-inherit">
              <Mic className="w-10 h-10 mx-auto mb-3 opacity-40 text-[#6C5CE7]" />
              <p className="text-sm font-medium">No dictations recorded yet.</p>
              <p className="text-xs text-slate-500 mt-1">Tap 'Start Voice Dictation' to begin speaking.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

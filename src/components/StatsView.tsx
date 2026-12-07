import React from 'react';
import { DictationRecord } from '../types';
import { BarChart3, FileText, Clock, Zap, TrendingUp, Award, Calendar } from 'lucide-react';

interface StatsViewProps {
  history: DictationRecord[];
  darkMode: boolean;
}

export const StatsView: React.FC<StatsViewProps> = ({ history, darkMode }) => {
  const totalWords = history.reduce((acc, curr) => acc + (curr.wordCount || 0), 0);
  const totalSessions = history.length;
  const avgWordsPerSession = totalSessions > 0 ? Math.round(totalWords / totalSessions) : 0;
  const minutesSaved = Math.round((totalWords / 40) * 0.7);

  return (
    <div className={`p-8 space-y-8 max-w-6xl mx-auto ${darkMode ? 'text-white' : 'text-slate-900'}`}>
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Productivity Statistics</h1>
        <p className="text-sm text-slate-400">Track your voice typing output, word counts, and estimated typing time saved.</p>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className={`p-6 rounded-3xl border ${darkMode ? 'bg-[#17171F] border-[#20202A]' : 'bg-white border-slate-200 shadow-sm'}`}>
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Words</span>
            <div className="p-3 rounded-2xl bg-[#6C5CE7]/10 text-[#6C5CE7]">
              <FileText className="w-6 h-6" />
            </div>
          </div>
          <div className="text-3xl font-extrabold">{totalWords.toLocaleString()}</div>
          <p className="text-xs text-slate-400 mt-2 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            <span>Active voice output</span>
          </p>
        </div>

        <div className={`p-6 rounded-3xl border ${darkMode ? 'bg-[#17171F] border-[#20202A]' : 'bg-white border-slate-200 shadow-sm'}`}>
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Time Saved</span>
            <div className="p-3 rounded-2xl bg-[#35C98A]/10 text-[#35C98A]">
              <Clock className="w-6 h-6" />
            </div>
          </div>
          <div className="text-3xl font-extrabold">{minutesSaved} <span className="text-lg font-medium text-slate-400">mins</span></div>
          <p className="text-xs text-slate-400 mt-2">Estimated vs manual typing</p>
        </div>

        <div className={`p-6 rounded-3xl border ${darkMode ? 'bg-[#17171F] border-[#20202A]' : 'bg-white border-slate-200 shadow-sm'}`}>
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Sessions</span>
            <div className="p-3 rounded-2xl bg-[#8B7CFF]/10 text-[#8B7CFF]">
              <Award className="w-6 h-6" />
            </div>
          </div>
          <div className="text-3xl font-extrabold">{totalSessions}</div>
          <p className="text-xs text-slate-400 mt-2">Dictation recordings</p>
        </div>

        <div className={`p-6 rounded-3xl border ${darkMode ? 'bg-[#17171F] border-[#20202A]' : 'bg-white border-slate-200 shadow-sm'}`}>
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Avg. Words / Session</span>
            <div className="p-3 rounded-2xl bg-purple-500/10 text-purple-400">
              <Zap className="w-6 h-6" />
            </div>
          </div>
          <div className="text-3xl font-extrabold">{avgWordsPerSession}</div>
          <p className="text-xs text-slate-400 mt-2">Per dictation session</p>
        </div>
      </div>

      {/* Visual Activity Breakdown */}
      <div className={`p-8 rounded-3xl border ${darkMode ? 'bg-[#17171F] border-[#20202A]' : 'bg-white border-slate-200 shadow-sm'}`}>
        <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-[#6C5CE7]" />
          <span>Usage Summary & Efficiency</span>
        </h3>
        <p className="text-sm text-slate-400 leading-relaxed">
          FLOW speeds up your daily messaging and writing by 3x compared to physical keyboard typing. By combining natural language understanding, filler removal, and automatic punctuation, every spoken sentence is instantly polished and ready to insert into any app.
        </p>
      </div>
    </div>
  );
};

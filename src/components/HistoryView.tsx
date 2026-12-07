import React, { useState } from 'react';
import { DictationRecord } from '../types';
import { History as HistoryIcon, Search, Trash2, Copy, Check, Edit2, FileText, Calendar, Clock } from 'lucide-react';

interface HistoryViewProps {
  history: DictationRecord[];
  onDeleteRecord: (id: string) => void;
  onClearHistory: () => void;
  darkMode: boolean;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  history,
  onDeleteRecord,
  onClearHistory,
  darkMode,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredHistory = history.filter(
    h =>
      h.finalText.toLowerCase().includes(searchTerm.toLowerCase()) ||
      h.transcript.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (h.appSource && h.appSource.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className={`p-8 space-y-6 max-w-6xl mx-auto ${darkMode ? 'text-white' : 'text-slate-900'}`}>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dictation History</h1>
          <p className="text-sm text-slate-400">Review, search, and copy past voice typing sessions stored locally.</p>
        </div>
        {history.length > 0 && (
          <button
            onClick={onClearHistory}
            className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-semibold rounded-xl transition-all flex items-center gap-2 self-start"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear All History</span>
          </button>
        )}
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search dictation transcripts..."
          className={`w-full pl-11 pr-4 py-3 rounded-2xl text-sm border outline-none transition-all ${
            darkMode ? 'bg-[#17171F] border-[#20202A] focus:border-[#6C5CE7] text-white' : 'bg-white border-slate-200 focus:border-[#6C5CE7] text-slate-900 shadow-sm'
          }`}
        />
      </div>

      {/* History List */}
      <div className="space-y-4">
        {filteredHistory.map((record) => (
          <div
            key={record.id}
            className={`p-6 rounded-2xl border transition-all ${
              darkMode ? 'bg-[#17171F] border-[#20202A] hover:border-[#6C5CE7]/50' : 'bg-white border-slate-200 hover:border-[#6C5CE7]/50 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#6C5CE7]/20 text-[#8B7CFF]">
                  {record.language}
                </span>
                {record.appSource && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-500/20 text-slate-300">
                    {record.appSource}
                  </span>
                )}
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{record.wordCount} words</span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleCopy(record.finalText, record.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors ${
                    copiedId === record.id
                      ? 'bg-[#35C98A] text-white'
                      : darkMode
                      ? 'bg-[#20202A] hover:bg-[#2A2A38] text-slate-300'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  {copiedId === record.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === record.id ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  onClick={() => onDeleteRecord(record.id)}
                  className="p-1.5 rounded-xl text-red-400 hover:bg-red-500/10 transition-colors"
                  title="Delete record"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-2 mb-3">
              <div className="text-sm font-semibold leading-relaxed text-white">
                "{record.finalText}"
              </div>
              <div className="text-xs text-slate-400 font-mono bg-black/20 p-2.5 rounded-xl">
                <span className="text-slate-500 font-sans font-medium mr-2">Raw:</span>
                {record.transcript}
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 pt-3 border-t border-inherit">
              <span>{new Date(record.createdAt).toLocaleString()}</span>
              <span>Style: {record.styleUsed || 'Balanced'}</span>
            </div>
          </div>
        ))}

        {filteredHistory.length === 0 && (
          <div className="text-center py-16 text-slate-400 border border-dashed rounded-3xl border-inherit">
            <HistoryIcon className="w-12 h-12 mx-auto mb-3 opacity-40 text-[#6C5CE7]" />
            <p className="text-base font-semibold">No dictations found.</p>
            <p className="text-xs text-slate-500 mt-1">Your past voice dictations will appear here automatically.</p>
          </div>
        )}
      </div>
    </div>
  );
};

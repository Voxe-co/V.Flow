import React, { useState } from 'react';
import { Snippet } from '../types';
import { Zap, Plus, Trash2, Search, Check, ToggleLeft, ToggleRight } from 'lucide-react';

interface SnippetsViewProps {
  snippets: Snippet[];
  onAddSnippet: (snippet: { triggerPhrase: string; expansionText: string }) => void;
  onToggleSnippet: (id: string) => void;
  onDeleteSnippet: (id: string) => void;
  darkMode: boolean;
}

export const SnippetsView: React.FC<SnippetsViewProps> = ({
  snippets,
  onAddSnippet,
  onToggleSnippet,
  onDeleteSnippet,
  darkMode,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [triggerPhrase, setTriggerPhrase] = useState('');
  const [expansionText, setExpansionText] = useState('');

  const filteredSnippets = snippets.filter(
    s =>
      s.triggerPhrase.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.expansionText.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!triggerPhrase.trim() || !expansionText.trim()) return;
    onAddSnippet({
      triggerPhrase: triggerPhrase.trim(),
      expansionText: expansionText.trim(),
    });
    setTriggerPhrase('');
    setExpansionText('');
    setShowAddModal(false);
  };

  return (
    <div className={`p-8 space-y-6 max-w-6xl mx-auto ${darkMode ? 'text-white' : 'text-slate-900'}`}>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Custom Snippets & Shortcuts</h1>
          <p className="text-sm text-slate-400">Create trigger phrases that automatically expand into complete saved text templates.</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-5 py-2.5 bg-[#6C5CE7] hover:opacity-90 text-white text-xs font-semibold rounded-xl shadow-lg shadow-[#6C5CE7]/30 flex items-center gap-2 transition-all self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Add Snippet</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search snippets..."
          className={`w-full pl-11 pr-4 py-3 rounded-2xl text-sm border outline-none transition-all ${
            darkMode ? 'bg-[#17171F] border-[#20202A] focus:border-[#6C5CE7] text-white' : 'bg-white border-slate-200 focus:border-[#6C5CE7] text-slate-900 shadow-sm'
          }`}
        />
      </div>

      {/* Snippets List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredSnippets.map((snippet) => (
          <div
            key={snippet.id}
            className={`p-6 rounded-2xl border space-y-4 transition-all ${
              darkMode ? 'bg-[#17171F] border-[#20202A] hover:border-[#6C5CE7]/50' : 'bg-white border-slate-200 hover:border-[#6C5CE7]/50 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-[#6C5CE7]/20 text-[#8B7CFF]">
                  Trigger: "{snippet.triggerPhrase}"
                </span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => onToggleSnippet(snippet.id)}
                  className={`flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg transition-colors ${
                    snippet.isEnabled !== false ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-500/20 text-slate-400'
                  }`}
                >
                  {snippet.isEnabled !== false ? 'Enabled' : 'Disabled'}
                </button>
                <button
                  onClick={() => onDeleteSnippet(snippet.id)}
                  className="p-1.5 rounded-xl text-red-400 hover:bg-red-500/10 transition-colors"
                  title="Delete snippet"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className={`p-4 rounded-xl text-xs font-medium whitespace-pre-line border ${darkMode ? 'bg-[#12121A] border-[#20202A] text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
              {snippet.expansionText}
            </div>
          </div>
        ))}
      </div>

      {filteredSnippets.length === 0 && (
        <div className="text-center py-16 text-slate-400 border border-dashed rounded-3xl border-inherit">
          <Zap className="w-12 h-12 mx-auto mb-3 opacity-40 text-[#6C5CE7]" />
          <p className="text-base font-semibold">No custom snippets found.</p>
          <p className="text-xs text-slate-500 mt-1">Add voice shortcuts like "my email" or "meeting link" to save time.</p>
        </div>
      )}

      {/* Add Snippet Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
          <div className={`w-full max-w-lg rounded-3xl p-6 shadow-2xl border space-y-6 ${darkMode ? 'bg-[#12121A] border-[#20202A] text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Create Custom Snippet</h2>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Trigger Phrase (spoken shortcut)</label>
                <input
                  type="text"
                  required
                  value={triggerPhrase}
                  onChange={(e) => setTriggerPhrase(e.target.value)}
                  placeholder="e.g. my email"
                  className={`w-full p-3 rounded-xl text-sm border outline-none ${darkMode ? 'bg-[#17171F] border-[#20202A] text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Expansion Text</label>
                <textarea
                  required
                  rows={4}
                  value={expansionText}
                  onChange={(e) => setExpansionText(e.target.value)}
                  placeholder="Type the full text template..."
                  className={`w-full p-3 rounded-xl text-sm border outline-none ${darkMode ? 'bg-[#17171F] border-[#20202A] text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                ></textarea>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-medium bg-slate-500/10 text-slate-400 hover:bg-slate-500/20"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#6C5CE7] hover:opacity-90 text-white text-xs font-semibold rounded-xl shadow-lg"
                >
                  Save Snippet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { DictionaryWord } from '../types';
import { BookOpen, Plus, Trash2, Search, Check, Sparkles } from 'lucide-react';

interface DictionaryViewProps {
  dictionary: DictionaryWord[];
  onAddWord: (word: { originalWord: string; preferredSpelling: string; language: string }) => void;
  onDeleteWord: (id: string) => void;
  darkMode: boolean;
}

export const DictionaryView: React.FC<DictionaryViewProps> = ({
  dictionary,
  onAddWord,
  onDeleteWord,
  darkMode,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [originalWord, setOriginalWord] = useState('');
  const [preferredSpelling, setPreferredSpelling] = useState('');
  const [language, setLanguage] = useState('English (US)');

  const filteredWords = dictionary.filter(
    w =>
      w.originalWord.toLowerCase().includes(searchTerm.toLowerCase()) ||
      w.preferredSpelling.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!originalWord.trim() || !preferredSpelling.trim()) return;
    onAddWord({
      originalWord: originalWord.trim(),
      preferredSpelling: preferredSpelling.trim(),
      language,
    });
    setOriginalWord('');
    setPreferredSpelling('');
    setShowAddModal(false);
  };

  return (
    <div className={`p-8 space-y-6 max-w-6xl mx-auto ${darkMode ? 'text-white' : 'text-slate-900'}`}>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Personal Dictionary</h1>
          <p className="text-sm text-slate-400">Teach AI custom names, spellings, brands, and technical terms to ensure perfect transcription.</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-5 py-2.5 bg-[#6C5CE7] hover:opacity-90 text-white text-xs font-semibold rounded-xl shadow-lg shadow-[#6C5CE7]/30 flex items-center gap-2 transition-all self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Add Custom Word</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search dictionary words..."
          className={`w-full pl-11 pr-4 py-3 rounded-2xl text-sm border outline-none transition-all ${
            darkMode ? 'bg-[#17171F] border-[#20202A] focus:border-[#6C5CE7] text-white' : 'bg-white border-slate-200 focus:border-[#6C5CE7] text-slate-900 shadow-sm'
          }`}
        />
      </div>

      {/* Dictionary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredWords.map((word) => (
          <div
            key={word.id}
            className={`p-5 rounded-2xl border flex items-center justify-between transition-all ${
              darkMode ? 'bg-[#17171F] border-[#20202A] hover:border-[#6C5CE7]/50' : 'bg-white border-slate-200 hover:border-[#6C5CE7]/50 shadow-sm'
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400 font-mono">Spoken: "{word.originalWord}"</span>
              </div>
              <div className="text-base font-bold text-[#8B7CFF] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                <span>{word.preferredSpelling}</span>
              </div>
              <span className="text-[10px] bg-slate-500/20 text-slate-300 px-2 py-0.5 rounded">
                {word.language}
              </span>
            </div>
            <button
              onClick={() => onDeleteWord(word.id)}
              className="p-2 rounded-xl text-red-400 hover:bg-red-500/10 transition-colors"
              title="Delete word"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {filteredWords.length === 0 && (
        <div className="text-center py-16 text-slate-400 border border-dashed rounded-3xl border-inherit">
          <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-40 text-[#6C5CE7]" />
          <p className="text-base font-semibold">No custom dictionary words found.</p>
          <p className="text-xs text-slate-500 mt-1">Add names or specialized acronyms to improve transcription accuracy.</p>
        </div>
      )}

      {/* Add Word Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-3xl p-6 shadow-2xl border space-y-6 ${darkMode ? 'bg-[#12121A] border-[#20202A] text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Add Custom Dictionary Word</h2>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Spoken Sound / Original Word</label>
                <input
                  type="text"
                  required
                  value={originalWord}
                  onChange={(e) => setOriginalWord(e.target.value)}
                  placeholder="e.g. Chris"
                  className={`w-full p-3 rounded-xl text-sm border outline-none ${darkMode ? 'bg-[#17171F] border-[#20202A] text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Preferred Correct Spelling</label>
                <input
                  type="text"
                  required
                  value={preferredSpelling}
                  onChange={(e) => setPreferredSpelling(e.target.value)}
                  placeholder="e.g. Krish"
                  className={`w-full p-3 rounded-xl text-sm border outline-none ${darkMode ? 'bg-[#17171F] border-[#20202A] text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Language</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className={`w-full p-3 rounded-xl text-sm border outline-none ${darkMode ? 'bg-[#17171F] border-[#20202A] text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                >
                  <option value="English (US)">English (US)</option>
                  <option value="English (India)">English (India)</option>
                  <option value="Hindi">Hindi</option>
                  <option value="Hinglish">Hinglish</option>
                </select>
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
                  Save Word
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

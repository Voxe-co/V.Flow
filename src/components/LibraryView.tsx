import React, { useState } from 'react';
import { DictationRecord, DictionaryWord, Snippet, UserSettings } from '../types';
import { DictionaryView } from './DictionaryView';
import { SnippetsView } from './SnippetsView';
import { StylesView } from './StylesView';
import { StatsView } from './StatsView';

interface LibraryViewProps {
  settings: UserSettings;
  updateSettings: (newSettings: Partial<UserSettings>) => void;
  dictionary: DictionaryWord[];
  onAddWord: (word: { originalWord: string; preferredSpelling: string; language: string }) => void;
  onDeleteWord: (id: string) => void;
  snippets: Snippet[];
  onAddSnippet: (snippet: { triggerPhrase: string; expansionText: string }) => void;
  onToggleSnippet: (id: string) => void;
  onDeleteSnippet: (id: string) => void;
  history: DictationRecord[];
  darkMode: boolean;
}

type LibrarySubTab = 'dictionary' | 'snippets' | 'styles' | 'stats';

export const LibraryView: React.FC<LibraryViewProps> = ({
  settings,
  updateSettings,
  dictionary,
  onAddWord,
  onDeleteWord,
  snippets,
  onAddSnippet,
  onToggleSnippet,
  onDeleteSnippet,
  history,
  darkMode,
}) => {
  const [subTab, setSubTab] = useState<LibrarySubTab>('dictionary');

  const tabs: { id: LibrarySubTab; label: string }[] = [
    { id: 'dictionary', label: 'Dictionary' },
    { id: 'snippets', label: 'Snippets' },
    { id: 'styles', label: 'Styles' },
    { id: 'stats', label: 'Stats' },
  ];

  return (
    <div className="max-w-5xl mx-auto">
      <div className="px-4 md:px-6 pt-5">
        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-[#17171F]">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id)}
              className={`min-h-[40px] rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                subTab === tab.id
                  ? 'bg-white dark:bg-[#6C5CE7] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-[#A3A3B2] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'dictionary' && (
        <DictionaryView
          dictionary={dictionary}
          onAddWord={onAddWord}
          onDeleteWord={onDeleteWord}
          darkMode={darkMode}
        />
      )}
      {subTab === 'snippets' && (
        <SnippetsView
          snippets={snippets}
          onAddSnippet={onAddSnippet}
          onToggleSnippet={onToggleSnippet}
          onDeleteSnippet={onDeleteSnippet}
          darkMode={darkMode}
        />
      )}
      {subTab === 'styles' && (
        <StylesView
          settings={settings}
          updateSettings={updateSettings}
          darkMode={darkMode}
        />
      )}
      {subTab === 'stats' && <StatsView history={history} darkMode={darkMode} />}
    </div>
  );
};

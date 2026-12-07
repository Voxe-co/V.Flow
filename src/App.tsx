import React, { useState, useEffect } from 'react';
import { ActiveTab, BubbleState, DictationRecord, DictionaryWord, Snippet, UserSettings } from './types';
import {
  getStoredSettings,
  saveStoredSettings,
  getStoredHistory,
  saveStoredHistory,
  getStoredDictionary,
  saveStoredDictionary,
  getStoredSnippets,
  saveStoredSnippets,
  getIsOnboarded,
  setIsOnboarded,
} from './storage';
import { Navbar } from './components/Navbar';
import { FloatingBubble } from './components/FloatingBubble';
import { DashboardView } from './components/DashboardView';
import { SandboxView } from './components/SandboxView';
import { HistoryView } from './components/HistoryView';
import { DictionaryView } from './components/DictionaryView';
import { SnippetsView } from './components/SnippetsView';
import { StylesView } from './components/StylesView';
import { StatsView } from './components/StatsView';
import { SettingsView } from './components/SettingsView';
import { DictationModal } from './components/DictationModal';
import { OnboardingModal } from './components/OnboardingModal';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [settings, setSettings] = useState<UserSettings>(getStoredSettings());
  const [history, setHistory] = useState<DictationRecord[]>(getStoredHistory());
  const [dictionary, setDictionary] = useState<DictionaryWord[]>(getStoredDictionary());
  const [snippets, setSnippets] = useState<Snippet[]>(getStoredSnippets());
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [bubbleState, setBubbleState] = useState<BubbleState>('idle');
  const [isDictationOpen, setIsDictationOpen] = useState(false);
  const [onboarded, setOnboarded] = useState<boolean>(getIsOnboarded());

  // Save settings on update
  const updateSettings = (newSettings: Partial<UserSettings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    saveStoredSettings(updated);
  };

  // History handlers
  const handleSaveDictation = (recordData: {
    transcript: string;
    finalText: string;
    language: string;
    wordCount: number;
    durationSeconds: number;
    appSource?: string;
    styleUsed?: string;
  }) => {
    const newRecord: DictationRecord = {
      id: `h_${Date.now()}`,
      ...recordData,
      createdAt: new Date().toISOString(),
    };
    const updated = [newRecord, ...history];
    setHistory(updated);
    saveStoredHistory(updated);
  };

  const handleDeleteHistoryRecord = (id: string) => {
    const updated = history.filter(h => h.id !== id);
    setHistory(updated);
    saveStoredHistory(updated);
  };

  const handleClearHistory = () => {
    setHistory([]);
    saveStoredHistory([]);
  };

  // Dictionary handlers
  const handleAddWord = (wordData: { originalWord: string; preferredSpelling: string; language: string }) => {
    const newWord: DictionaryWord = {
      id: `w_${Date.now()}`,
      ...wordData,
      createdAt: new Date().toISOString(),
    };
    const updated = [...dictionary, newWord];
    setDictionary(updated);
    saveStoredDictionary(updated);
  };

  const handleDeleteWord = (id: string) => {
    const updated = dictionary.filter(w => w.id !== id);
    setDictionary(updated);
    saveStoredDictionary(updated);
  };

  // Snippet handlers
  const handleAddSnippet = (snippetData: { triggerPhrase: string; expansionText: string }) => {
    const newSnippet: Snippet = {
      id: `s_${Date.now()}`,
      ...snippetData,
      isEnabled: true,
      createdAt: new Date().toISOString(),
    };
    const updated = [...snippets, newSnippet];
    setSnippets(updated);
    saveStoredSnippets(updated);
  };

  const handleToggleSnippet = (id: string) => {
    const updated = snippets.map(s => (s.id === id ? { ...s, isEnabled: s.isEnabled === false } : s));
    setSnippets(updated);
    saveStoredSnippets(updated);
  };

  const handleDeleteSnippet = (id: string) => {
    const updated = snippets.filter(s => s.id !== id);
    setSnippets(updated);
    saveStoredSnippets(updated);
  };

  // Bubble click handler
  const handleBubbleClick = () => {
    setIsDictationOpen(true);
    setBubbleState('listening');
  };

  return (
    <div className={`flex h-screen w-screen overflow-hidden ${darkMode ? 'bg-[#0B0B10] text-white' : 'bg-slate-100 text-slate-900'}`}>
      {/* Onboarding Wizard Modal */}
      <OnboardingModal
        isOpen={!onboarded}
        onComplete={(newSettings) => {
          updateSettings(newSettings);
          setIsOnboarded(true);
          setOnboarded(true);
        }}
      />

      {/* Active Dictation Modal */}
      <DictationModal
        isOpen={isDictationOpen}
        onClose={() => {
          setIsDictationOpen(false);
          setBubbleState('idle');
        }}
        settings={settings}
        dictionary={dictionary}
        snippets={snippets}
        onSaveDictation={handleSaveDictation}
        darkMode={darkMode}
      />

      {/* Floating Microphone Bubble */}
      {!settings.snoozed && (
        <FloatingBubble
          state={bubbleState}
          onClick={handleBubbleClick}
          darkMode={darkMode}
        />
      )}

      {/* Sidebar Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        settings={settings}
        updateSettings={updateSettings}
        onOpenDictation={() => setIsDictationOpen(true)}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
      />

      {/* Main View Area */}
      <main className="flex-1 overflow-y-auto">
        {activeTab === 'dashboard' && (
          <DashboardView
            settings={settings}
            history={history}
            onOpenDictation={() => setIsDictationOpen(true)}
            onNavigate={setActiveTab}
            darkMode={darkMode}
          />
        )}
        {activeTab === 'sandbox' && (
          <SandboxView
            settings={settings}
            dictionary={dictionary}
            snippets={snippets}
            onSaveDictation={handleSaveDictation}
            darkMode={darkMode}
          />
        )}
        {activeTab === 'history' && (
          <HistoryView
            history={history}
            onDeleteRecord={handleDeleteHistoryRecord}
            onClearHistory={handleClearHistory}
            darkMode={darkMode}
          />
        )}
        {activeTab === 'dictionary' && (
          <DictionaryView
            dictionary={dictionary}
            onAddWord={handleAddWord}
            onDeleteWord={handleDeleteWord}
            darkMode={darkMode}
          />
        )}
        {activeTab === 'snippets' && (
          <SnippetsView
            snippets={snippets}
            onAddSnippet={handleAddSnippet}
            onToggleSnippet={handleToggleSnippet}
            onDeleteSnippet={handleDeleteSnippet}
            darkMode={darkMode}
          />
        )}
        {activeTab === 'styles' && (
          <StylesView
            settings={settings}
            updateSettings={updateSettings}
            darkMode={darkMode}
          />
        )}
        {activeTab === 'stats' && (
          <StatsView
            history={history}
            darkMode={darkMode}
          />
        )}
        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            updateSettings={updateSettings}
            onClearHistory={handleClearHistory}
            darkMode={darkMode}
          />
        )}
      </main>
    </div>
  );
}

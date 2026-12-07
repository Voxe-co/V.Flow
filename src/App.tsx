import React, { useCallback, useEffect, useState } from 'react';
import {
  ActiveTab,
  DictationRecord,
  DictionaryWord,
  Snippet,
  UserSettings,
} from './types';
import {
  getStoredDictionary,
  getStoredHistory,
  getStoredSettings,
  getStoredSnippets,
  saveStoredDictionary,
  saveStoredHistory,
  saveStoredSettings,
  saveStoredSnippets,
} from './storage';
import {
  getNativeStatus,
  NativeSystemStatus,
  openNativeAccessibility,
  pullNativeDictationHistory,
  requestNativeMicrophone,
  requestNativeOverlay,
  startNativeFloatingBubble,
  stopNativeFloatingBubble,
  syncNativeConfig,
} from './native/flowBridge';
import { Navbar } from './components/Navbar';
import { FloatingBubble } from './components/FloatingBubble';
import { DashboardView } from './components/DashboardView';
import { SandboxView } from './components/SandboxView';
import { HistoryView } from './components/HistoryView';
import { LibraryView } from './components/LibraryView';
import { SettingsView } from './components/SettingsView';
import { DictationModal } from './components/DictationModal';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [settings, setSettings] = useState<UserSettings>(getStoredSettings);
  const [history, setHistory] = useState<DictationRecord[]>(getStoredHistory);
  const [dictionary, setDictionary] = useState<DictionaryWord[]>(getStoredDictionary);
  const [snippets, setSnippets] = useState<Snippet[]>(getStoredSnippets);
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [isDictationOpen, setIsDictationOpen] = useState(false);
  const [nativeStatus, setNativeStatus] = useState<NativeSystemStatus>({
    isNativeAndroid: false,
    microphoneGranted: false,
    overlayGranted: true,
    accessibilityEnabled: true,
    notificationsGranted: true,
    bubbleRunning: false,
  });

  // Sync Tailwind v4 `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const refreshNativeState = useCallback(async () => {
    const status = await getNativeStatus();
    setNativeStatus(status);

    // Import any dictations recorded outside the app via the Android floating bubble
    const nativeRecords = await pullNativeDictationHistory();
    if (nativeRecords.length > 0) {
      setHistory((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const fresh = nativeRecords.filter((r) => !existingIds.has(r.id));
        if (fresh.length === 0) return prev;
        const merged = [...fresh, ...prev];
        saveStoredHistory(merged);
        return merged;
      });
    }
  }, []);

  // Poll/refresh native Android status on launch & whenever returning from Android System Settings
  useEffect(() => {
    refreshNativeState();
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        refreshNativeState();
      }
    };
    window.addEventListener('focus', refreshNativeState);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.removeEventListener('focus', refreshNativeState);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [refreshNativeState]);

  // Keep native Android SharedPreferences synced with latest settings, dictionary, and snippets
  useEffect(() => {
    syncNativeConfig(settings, dictionary, snippets);
  }, [settings, dictionary, snippets]);

  const updateSettings = (newSettings: Partial<UserSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      saveStoredSettings(updated);
      return updated;
    });
  };

  const handleSaveDictation = (recordData: {
    transcript: string;
    finalText: string;
    language: string;
    wordCount: number;
    durationSeconds: number;
    appSource?: string;
    styleUsed?: string;
  }) => {
    if (!settings.historyEnabled) return;
    const newRecord: DictationRecord = {
      id: `h_${Date.now()}`,
      ...recordData,
      createdAt: new Date().toISOString(),
    };
    setHistory((prev) => {
      const updated = [newRecord, ...prev];
      saveStoredHistory(updated);
      return updated;
    });
  };

  const handleDeleteHistoryRecord = (id: string) => {
    setHistory((prev) => {
      const updated = prev.filter((h) => h.id !== id);
      saveStoredHistory(updated);
      return updated;
    });
  };

  const handleClearHistory = () => {
    setHistory([]);
    saveStoredHistory([]);
  };

  const handleAddWord = (wordData: {
    originalWord: string;
    preferredSpelling: string;
    language: string;
  }) => {
    const newWord: DictionaryWord = {
      id: `w_${Date.now()}`,
      ...wordData,
      createdAt: new Date().toISOString(),
    };
    setDictionary((prev) => {
      const updated = [...prev, newWord];
      saveStoredDictionary(updated);
      return updated;
    });
  };

  const handleDeleteWord = (id: string) => {
    setDictionary((prev) => {
      const updated = prev.filter((w) => w.id !== id);
      saveStoredDictionary(updated);
      return updated;
    });
  };

  const handleAddSnippet = (snippetData: {
    triggerPhrase: string;
    expansionText: string;
  }) => {
    const newSnippet: Snippet = {
      id: `s_${Date.now()}`,
      ...snippetData,
      isEnabled: true,
      createdAt: new Date().toISOString(),
    };
    setSnippets((prev) => {
      const updated = [...prev, newSnippet];
      saveStoredSnippets(updated);
      return updated;
    });
  };

  const handleToggleSnippet = (id: string) => {
    setSnippets((prev) => {
      const updated = prev.map((s) =>
        s.id === id ? { ...s, isEnabled: s.isEnabled === false } : s
      );
      saveStoredSnippets(updated);
      return updated;
    });
  };

  const handleDeleteSnippet = (id: string) => {
    setSnippets((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      saveStoredSnippets(updated);
      return updated;
    });
  };

  const handleRequestMic = async () => {
    try {
      await requestNativeMicrophone();
    } catch {
      // handled gracefully by status check
    }
    window.setTimeout(refreshNativeState, 600);
  };

  const handleRequestOverlay = async () => {
    await requestNativeOverlay();
  };

  const handleOpenAccessibility = async () => {
    await openNativeAccessibility();
  };

  const handleToggleSystemBubble = async () => {
    if (nativeStatus.isNativeAndroid) {
      if (nativeStatus.bubbleRunning) {
        await stopNativeFloatingBubble();
      } else {
        if (!nativeStatus.microphoneGranted) {
          await requestNativeMicrophone();
        }
        if (!nativeStatus.overlayGranted) {
          await requestNativeOverlay();
          return;
        }
        await syncNativeConfig(settings, dictionary, snippets);
        await startNativeFloatingBubble();
      }
      window.setTimeout(refreshNativeState, 350);
    } else {
      updateSettings({ snoozed: !settings.snoozed });
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-slate-50 dark:bg-[#0B0B10] text-slate-900 dark:text-white overflow-x-hidden">
      <DictationModal
        isOpen={isDictationOpen}
        onClose={() => setIsDictationOpen(false)}
        settings={settings}
        dictionary={dictionary}
        snippets={snippets}
        onSaveDictation={handleSaveDictation}
      />

      {/* In-app interactive floating pill (hidden when native system overlay is already active on Android) */}
      {!settings.snoozed && !nativeStatus.bubbleRunning && (
        <FloatingBubble
          settings={settings}
          dictionary={dictionary}
          snippets={snippets}
          onSaveDictation={handleSaveDictation}
          onFallbackOpenModal={() => setIsDictationOpen(true)}
        />
      )}

      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenDictation={() => setIsDictationOpen(true)}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
      />

      <main className="flex-1 pb-24 md:pb-10">
        {activeTab === 'dashboard' && (
          <DashboardView
            settings={settings}
            history={history}
            nativeStatus={nativeStatus}
            onRefreshNativeStatus={refreshNativeState}
            onToggleSystemBubble={handleToggleSystemBubble}
            onRequestMic={handleRequestMic}
            onRequestOverlay={handleRequestOverlay}
            onOpenAccessibility={handleOpenAccessibility}
            onOpenDictation={() => setIsDictationOpen(true)}
            onNavigate={setActiveTab}
          />
        )}
        {activeTab === 'sandbox' && (
          <SandboxView
            settings={settings}
            dictionary={dictionary}
            snippets={snippets}
            onSaveDictation={handleSaveDictation}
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
        {activeTab === 'library' && (
          <LibraryView
            settings={settings}
            updateSettings={updateSettings}
            dictionary={dictionary}
            onAddWord={handleAddWord}
            onDeleteWord={handleDeleteWord}
            snippets={snippets}
            onAddSnippet={handleAddSnippet}
            onToggleSnippet={handleToggleSnippet}
            onDeleteSnippet={handleDeleteSnippet}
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

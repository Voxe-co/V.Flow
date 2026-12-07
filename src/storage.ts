import { DictationRecord, DictionaryWord, Snippet, UserSettings } from './types';

const STORAGE_KEYS = {
  SETTINGS: 'flow_user_settings_v1',
  HISTORY: 'flow_dictation_history_v1',
  DICTIONARY: 'flow_personal_dictionary_v1',
  SNIPPETS: 'flow_custom_snippets_v1',
  ONBOARDED: 'flow_onboarded_v1',
};

export const DEFAULT_SETTINGS: UserSettings = {
  preferredLanguage: 'English (US)',
  outputScript: 'Latin / Roman',
  cleanupIntensity: 'Balanced',
  preferredStyle: 'Casual',
  autoPunctuation: true,
  audioRetentionEnabled: false,
  historyEnabled: true,
  bubbleDraggable: true,
  snoozed: false,
};

export const INITIAL_DICTIONARY: DictionaryWord[] = [
  { id: '1', originalWord: 'Krish', preferredSpelling: 'Krish', language: 'English (US)', createdAt: new Date().toISOString() },
  { id: '2', originalWord: 'Wispr', preferredSpelling: 'FLOW', language: 'English (US)', createdAt: new Date().toISOString() },
  { id: '3', originalWord: 'bhai', preferredSpelling: 'bhai', language: 'Hinglish', createdAt: new Date().toISOString() },
];

export const INITIAL_SNIPPETS: Snippet[] = [
  { id: '1', triggerPhrase: 'my email', expansionText: 'Hello,\n\nThank you for reaching out. I will review your message and get back to you shortly.\n\nBest regards', isEnabled: true, createdAt: new Date().toISOString() },
  { id: '2', triggerPhrase: 'on my way', expansionText: 'Hey, I am on my way and will reach in about 15 minutes.', isEnabled: true, createdAt: new Date().toISOString() },
  { id: '3', triggerPhrase: 'meeting link', expansionText: 'Here is the video meeting link: https://meet.google.com/abc-defg-hij', isEnabled: true, createdAt: new Date().toISOString() },
];

export const INITIAL_HISTORY: DictationRecord[] = [
  {
    id: 'h1',
    transcript: 'um I think we should probably start the project tomorrow morning at 10 AM',
    finalText: 'I think we should probably start the project tomorrow morning at 10:00 AM.',
    language: 'English (US)',
    wordCount: 14,
    durationSeconds: 4,
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    appSource: 'Gmail',
    styleUsed: 'Professional',
  },
  {
    id: 'h2',
    transcript: 'Hey bhai mujhe kal ek important meeting attend karni hai so please remind me',
    finalText: 'Hey bhai, mujhe kal ek important meeting attend karni hai, so please remind me.',
    language: 'Hinglish',
    wordCount: 13,
    durationSeconds: 5,
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    appSource: 'WhatsApp',
    styleUsed: 'Casual',
  },
];

export function getStoredSettings(): UserSettings {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    return data ? { ...DEFAULT_SETTINGS, ...JSON.parse(data) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveStoredSettings(settings: UserSettings): void {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

export function getStoredHistory(): DictationRecord[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.HISTORY);
    return data ? JSON.parse(data) : INITIAL_HISTORY;
  } catch {
    return INITIAL_HISTORY;
  }
}

export function saveStoredHistory(history: DictationRecord[]): void {
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
}

export function getStoredDictionary(): DictionaryWord[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.DICTIONARY);
    return data ? JSON.parse(data) : INITIAL_DICTIONARY;
  } catch {
    return INITIAL_DICTIONARY;
  }
}

export function saveStoredDictionary(dict: DictionaryWord[]): void {
  localStorage.setItem(STORAGE_KEYS.DICTIONARY, JSON.stringify(dict));
}

export function getStoredSnippets(): Snippet[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.SNIPPETS);
    return data ? JSON.parse(data) : INITIAL_SNIPPETS;
  } catch {
    return INITIAL_SNIPPETS;
  }
}

export function saveStoredSnippets(snippets: Snippet[]): void {
  localStorage.setItem(STORAGE_KEYS.SNIPPETS, JSON.stringify(snippets));
}

export function getIsOnboarded(): boolean {
  return localStorage.getItem(STORAGE_KEYS.ONBOARDED) === 'true';
}

export function setIsOnboarded(val: boolean): void {
  localStorage.setItem(STORAGE_KEYS.ONBOARDED, val ? 'true' : 'false');
}

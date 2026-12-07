export type BubbleState = 'idle' | 'listening' | 'processing' | 'success' | 'error';

export type CleanupIntensity = 'Minimal' | 'Balanced' | 'Polished';

export type WritingStyle = 'Casual' | 'Professional' | 'Formal' | 'Friendly' | 'Concise' | 'Detailed';

export type LanguageOption = 'English (US)' | 'English (India)' | 'Hindi' | 'Hinglish';

export interface DictationRecord {
  id: string;
  transcript: string;
  finalText: string;
  language: string;
  wordCount: number;
  durationSeconds: number;
  createdAt: string;
  appSource?: string;
  styleUsed?: string;
}

export interface DictionaryWord {
  id: string;
  originalWord: string;
  preferredSpelling: string;
  language: string;
  createdAt: string;
}

export interface Snippet {
  id: string;
  triggerPhrase: string;
  expansionText: string;
  isEnabled: boolean;
  createdAt: string;
}

export interface UserSettings {
  preferredLanguage: LanguageOption;
  outputScript: string;
  cleanupIntensity: CleanupIntensity;
  preferredStyle: WritingStyle;
  autoPunctuation: boolean;
  audioRetentionEnabled: boolean;
  historyEnabled: boolean;
  bubbleDraggable: boolean;
  snoozed: boolean;
}

export type ActiveTab = 'dashboard' | 'sandbox' | 'history' | 'dictionary' | 'snippets' | 'styles' | 'stats' | 'settings';

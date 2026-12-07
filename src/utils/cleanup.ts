import { CleanupIntensity, DictionaryWord, LanguageOption, Snippet, WritingStyle } from '../types';

interface CleanupParams {
  transcript: string;
  language: LanguageOption;
  intensity: CleanupIntensity;
  style: WritingStyle;
  customDictionary: DictionaryWord[];
  snippets: Snippet[];
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function localSmartCleanup({
  transcript,
  intensity,
  customDictionary,
  snippets,
}: CleanupParams): string {
  let text = transcript.trim();
  if (!text) return '';

  // 1. Expand enabled snippets
  for (const snippet of snippets) {
    if (snippet.isEnabled !== false && snippet.triggerPhrase && snippet.expansionText) {
      const regex = new RegExp(`\\b${escapeRegExp(snippet.triggerPhrase)}\\b`, 'gi');
      text = text.replace(regex, snippet.expansionText);
    }
  }

  // 2. Apply personal dictionary spellings
  for (const entry of customDictionary) {
    if (entry.originalWord && entry.preferredSpelling) {
      const regex = new RegExp(`\\b${escapeRegExp(entry.originalWord)}\\b`, 'gi');
      text = text.replace(regex, entry.preferredSpelling);
    }
  }

  // 3. Smart backtracking for common spoken corrections
  text = text
    .replace(/(\b\d+(?::\d+)?\s*(?:AM|PM|am|pm)?)\s*,?\s*(?:actually|no\s*,?\s*sorry)\s*,?\s*(?:make\s+(?:that|it)\s+)?(\d+(?::\d+)?\s*(?:AM|PM|am|pm)?)/gi, '$2')
    .replace(/(\b\d[\d,]*)\s*[.,]?\s*(?:no\s*,?\s*sorry|actually)\s*,?\s*(?:make\s+(?:that|it)\s+)?(\d[\d,]*)/gi, '$2')
    .replace(/(to\s+\w+)\s*,?\s*(?:actually\s+send\s+it\s+to|no\s*,?\s*sorry\s*,?\s*to)\s+(\w+)/gi, 'to $2');

  // 4. Filler removal for Balanced and Polished intensities
  if (intensity !== 'Minimal') {
    text = text.replace(/\b(?:um+|uh+|hmm+|er+|ah+|you know)\b[,\s]*/gi, ' ');
    // Remove immediate repeated phrases like "I want to, I want to"
    text = text.replace(/\b(\w+(?:\s+\w+){0,2})[,\s]+\1\b/gi, '$1');
  }

  // 5. Clean extra spacing & fix punctuation spacing
  text = text
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,!?;:])/g, '$1')
    .trim();

  // 6. Capitalize first letter and add trailing punctuation if missing
  if (text.length > 0) {
    text = text.charAt(0).toUpperCase() + text.slice(1);
    if (!/[.!?]$/.test(text) && !text.includes('\n')) {
      text += '.';
    }
  }

  return text;
}

export async function cleanTranscript(params: CleanupParams): Promise<{ cleaned: string; wordCount: number }> {
  const isCapacitorLocal =
    typeof window !== 'undefined' &&
    (window.location.protocol === 'capacitor:' ||
      (window.location.hostname === 'localhost' && window.location.port === ''));

  if (!isCapacitorLocal) {
    try {
      const response = await fetch('/api/cleanup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      if (response.ok) {
        const data = await response.json();
        if (data.success && typeof data.cleaned === 'string') {
          return {
            cleaned: data.cleaned,
            wordCount: data.wordCount ?? data.cleaned.split(/\s+/).filter(Boolean).length,
          };
        }
      }
    } catch {
      // Fall through to offline/local smart cleanup
    }
  }

  const cleaned = localSmartCleanup(params);
  return {
    cleaned,
    wordCount: cleaned.split(/\s+/).filter(Boolean).length,
  };
}

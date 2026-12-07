import { CleanupIntensity, DictionaryWord, LanguageOption, Snippet, WritingStyle } from '../types';
import { isAndroidNativeApp, LIVE_API_BASE } from '../native/flowBridge';

interface CleanupParams {
  transcript: string;
  language: LanguageOption;
  outputScript?: string;
  intensity: CleanupIntensity;
  style: WritingStyle;
  autoPunctuation?: boolean;
  appContext?: string;
  customDictionary: DictionaryWord[];
  snippets: Snippet[];
}

function getApiUrl(path: string): string {
  if (isAndroidNativeApp()) {
    return `${LIVE_API_BASE}${path}`;
  }
  return path;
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

  // 3. Smart backtracking for spoken corrections
  text = text
    .replace(
      /(\b\d+(?::\d+)?\s*(?:AM|PM|am|pm)?)\s*,?\s*(?:actually|no\s*,?\s*sorry)\s*,?\s*(?:make\s+(?:that|it)\s+)?(\d+(?::\d+)?\s*(?:AM|PM|am|pm)?)/gi,
      '$2'
    )
    .replace(
      /(\b\d[\d,]*)\s*[.,]?\s*(?:no\s*,?\s*sorry|actually)\s*,?\s*(?:make\s+(?:that|it)\s+)?(\d[\d,]*)/gi,
      '$2'
    )
    .replace(
      /(to\s+\w+)\s*,?\s*(?:actually\s+send\s+it\s+to|no\s*,?\s*sorry\s*,?\s*to)\s+(\w+)/gi,
      'to $2'
    );

  // 4. Filler removal & immediate duplicate cleanup
  if (intensity !== 'Minimal') {
    text = text.replace(/\b(?:um+|uh+|hmm+|er+|ah+|you know)\b[,\s]*/gi, ' ');
    text = text.replace(/\b(\w+(?:\s+\w+){0,2})[,\s]+\1\b/gi, '$1');
  }

  // 5. Spacing & punctuation polish
  text = text
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,!?;:])/g, '$1')
    .trim();

  if (text.length > 0) {
    text = text.charAt(0).toUpperCase() + text.slice(1);
    if (!/[.!?]$/.test(text) && !text.includes('\n')) {
      text += '.';
    }
  }

  return text;
}

export async function cleanTranscript(
  params: CleanupParams
): Promise<{ cleaned: string; wordCount: number; source: 'gemini' | 'local' }> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);

    const response = await fetch(getApiUrl('/api/cleanup'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (response.ok) {
      const data = await response.json();
      if (data.success && typeof data.cleaned === 'string' && data.cleaned.trim()) {
        return {
          cleaned: data.cleaned.trim(),
          wordCount: data.wordCount ?? data.cleaned.trim().split(/\s+/).filter(Boolean).length,
          source: 'gemini',
        };
      }
    }
  } catch {
    // Fallback to fast on-device smart cleanup when offline or backend unreachable
  }

  const cleaned = localSmartCleanup(params);
  return {
    cleaned,
    wordCount: cleaned.split(/\s+/).filter(Boolean).length,
    source: 'local',
  };
}

export async function transcribeAudioBlob(
  audioBlob: Blob,
  language: LanguageOption
): Promise<string> {
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read recorded audio'));
    reader.readAsDataURL(audioBlob);
  });

  const response = await fetch(getApiUrl('/api/transcribe-audio'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      audioBase64: base64,
      mimeType: audioBlob.type || 'audio/webm',
      language,
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error || 'Audio transcription failed');
  }

  const data = await response.json();
  return (data.transcript || '').trim();
}

export async function runAiCommand(
  text: string,
  command: string,
  language: LanguageOption
): Promise<string> {
  const response = await fetch(getApiUrl('/api/command'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, command, language }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error || 'AI command failed');
  }

  const data = await response.json();
  return (data.result || text).trim();
}

/**
 * Injects text cleanly at the cursor position of any focused HTML input/textarea
 * while triggering React's controlled input state updates.
 */
export function injectTextIntoElement(
  el: HTMLInputElement | HTMLTextAreaElement,
  textToInsert: string
): boolean {
  try {
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    const before = el.value.slice(0, start);
    const after = el.value.slice(end);
    const needsLeadSpace = before.length > 0 && !/\s$/.test(before);
    const needsTrailSpace = after.length > 0 && !/^\s/.test(after);
    const nextValue = `${before}${needsLeadSpace ? ' ' : ''}${textToInsert}${needsTrailSpace ? ' ' : ''}${after}`;
    const nextCursor = `${before}${needsLeadSpace ? ' ' : ''}${textToInsert}`.length;

    const proto =
      el instanceof HTMLTextAreaElement
        ? window.HTMLTextAreaElement.prototype
        : window.HTMLInputElement.prototype;
    const valueSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (valueSetter) {
      valueSetter.call(el, nextValue);
    } else {
      el.value = nextValue;
    }

    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.focus();
    el.setSelectionRange(nextCursor, nextCursor);
    return true;
  } catch {
    return false;
  }
}

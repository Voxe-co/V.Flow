import React, { useRef, useState } from 'react';
import { DictionaryWord, Snippet, UserSettings } from '../types';
import { cleanTranscript, injectTextIntoElement } from '../utils/cleanup';
import { Check, Loader2, Send, Wand2 } from 'lucide-react';

interface SandboxViewProps {
  settings: UserSettings;
  dictionary: DictionaryWord[];
  snippets: Snippet[];
  onSaveDictation: (record: {
    transcript: string;
    finalText: string;
    language: string;
    wordCount: number;
    durationSeconds: number;
    appSource?: string;
    styleUsed?: string;
  }) => void;
}

type AppId = 'whatsapp' | 'gmail' | 'docs' | 'chatgpt' | 'instagram';

interface ChatMessage {
  id: string;
  sender: 'them' | 'me';
  text: string;
  time: string;
}

const APPS: {
  id: AppId;
  name: string;
  accent: string;
  placeholder: string;
  initialPrompt: string;
}[] = [
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    accent: 'bg-emerald-600',
    placeholder: 'Tap here, then tap the floating FLOW pill to speak & inject…',
    initialPrompt: 'Kal ki meeting ka time confirm kar dena bhai.',
  },
  {
    id: 'gmail',
    name: 'Gmail',
    accent: 'bg-rose-600',
    placeholder: 'Compose email — tap here and speak using FLOW…',
    initialPrompt: 'Hi, could you share the revised project budget and timeline?',
  },
  {
    id: 'docs',
    name: 'Google Docs',
    accent: 'bg-blue-600',
    placeholder: 'Dictate notes, bullet lists, or paragraphs here…',
    initialPrompt: 'Project Requirements — Q1 Milestone Notes',
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    accent: 'bg-teal-600',
    placeholder: 'Speak a prompt naturally and inject it here…',
    initialPrompt: 'What would you like to build or refine today?',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    accent: 'bg-pink-600',
    placeholder: 'Message…',
    initialPrompt: 'New reel edit looks super clean! When are you posting?',
  },
];

const SAMPLE_PHRASES = [
  {
    label: 'Hinglish',
    raw: 'um hey bhai mujhe kal ek important meeting attend karni hai so please remind me at five thirty pm',
  },
  {
    label: 'Backtracking',
    raw: 'let us meet tomorrow at 5 PM actually make that 6 PM and my budget is 50000 no sorry 40000 rupees',
  },
  {
    label: 'List + Snippet',
    raw: 'I need three things one a laptop two a mouse three a keyboard and please send my email',
  },
];

export const SandboxView: React.FC<SandboxViewProps> = ({
  settings,
  dictionary,
  snippets,
  onSaveDictation,
}) => {
  const [selectedApp, setSelectedApp] = useState<AppId>('whatsapp');
  const [inputText, setInputText] = useState('');
  const [injectStatus, setInjectStatus] = useState<'idle' | 'polishing' | 'injecting' | 'injected'>('idle');
  const [messagesByApp, setMessagesByApp] = useState<Record<AppId, ChatMessage[]>>({
    whatsapp: [
      { id: 'w1', sender: 'them', text: 'Kal ki meeting ka time confirm kar dena bhai.', time: '10:12 AM' },
    ],
    gmail: [
      { id: 'g1', sender: 'them', text: 'Hi, could you share the revised project budget and timeline?', time: '09:40 AM' },
    ],
    docs: [
      { id: 'd1', sender: 'them', text: 'Document ready. Focus the editor below and dictate with FLOW.', time: 'Draft' },
    ],
    chatgpt: [
      { id: 'c1', sender: 'them', text: 'How can I help you today? Dictate your prompt below.', time: 'Now' },
    ],
    instagram: [
      { id: 'i1', sender: 'them', text: 'New reel edit looks super clean! When are you posting?', time: '2m ago' },
    ],
  });

  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const currentApp = APPS.find((a) => a.id === selectedApp) || APPS[0];
  const messages = messagesByApp[selectedApp];

  const handleSend = () => {
    const trimmed = inputText.trim();
    if (!trimmed) return;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setMessagesByApp((prev) => ({
      ...prev,
      [selectedApp]: [
        ...prev[selectedApp],
        { id: `m_${Date.now()}`, sender: 'me', text: trimmed, time: nowTime },
      ],
    }));
    setInputText('');
  };

  const handleSampleInjection = async (rawPhrase: string) => {
    if (injectStatus !== 'idle') return;
    setInjectStatus('polishing');

    const result = await cleanTranscript({
      transcript: rawPhrase,
      language: settings.preferredLanguage,
      outputScript: settings.outputScript,
      intensity: settings.cleanupIntensity,
      style: settings.preferredStyle,
      autoPunctuation: settings.autoPunctuation,
      appContext: currentApp.name,
      customDictionary: dictionary,
      snippets,
    });

    setInjectStatus('injecting');
    window.setTimeout(() => {
      if (inputRef.current) {
        injectTextIntoElement(inputRef.current, result.cleaned);
      } else {
        setInputText((prev) => (prev ? `${prev} ${result.cleaned}` : result.cleaned));
      }

      onSaveDictation({
        transcript: rawPhrase,
        finalText: result.cleaned,
        language: settings.preferredLanguage,
        wordCount: result.wordCount,
        durationSeconds: 3,
        appSource: currentApp.name,
        styleUsed: settings.preferredStyle,
      });

      setInjectStatus('injected');
      window.setTimeout(() => setInjectStatus('idle'), 1800);
    }, 260);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 py-5 space-y-5">
      <div className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          App Injection Tester
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-[#A3A3B2]">
          Tap inside the message box below and use the floating FLOW pill to speak and auto-inject text.
        </p>
      </div>

      {/* App Selector */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {APPS.map((app) => (
          <button
            key={app.id}
            onClick={() => setSelectedApp(app.id)}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              selectedApp === app.id
                ? 'bg-[#6C5CE7] text-white'
                : 'bg-white dark:bg-[#15151E] border border-slate-200 dark:border-[#242432] text-slate-700 dark:text-slate-300'
            }`}
          >
            {app.name}
          </button>
        ))}
      </div>

      {/* Interactive App Composer Surface */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#22222E] bg-white dark:bg-[#15151E] overflow-hidden flex flex-col">
        {/* Destination App Header */}
        <div className={`px-4 py-3 text-white flex items-center justify-between ${currentApp.accent}`}>
          <span className="text-sm font-bold">{currentApp.name}</span>
          <span className="text-xs text-white/85">
            {injectStatus === 'polishing'
              ? 'Polishing…'
              : injectStatus === 'injecting'
              ? 'Injecting…'
              : injectStatus === 'injected'
              ? 'Injected'
              : 'Ready for FLOW'}
          </span>
        </div>

        {/* Message / Document Feed */}
        <div className="p-4 space-y-3 min-h-[220px] max-h-[300px] overflow-y-auto bg-slate-50 dark:bg-[#0E0E15]">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender === 'me' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                  msg.sender === 'me'
                    ? 'bg-[#6C5CE7] text-white'
                    : 'bg-white dark:bg-[#1B1B26] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-[#262635]'
                }`}
              >
                <p>{msg.text}</p>
                <div
                  className={`text-[10px] mt-1 tabular-nums ${
                    msg.sender === 'me' ? 'text-white/70 text-right' : 'text-slate-400'
                  }`}
                >
                  {msg.time}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Editable Target Input Field */}
        <div className="p-3 border-t border-slate-200 dark:border-[#22222E] bg-white dark:bg-[#15151E] flex items-end gap-2">
          <textarea
            ref={inputRef}
            rows={2}
            data-flow-app={currentApp.name}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={currentApp.placeholder}
            className="flex-1 rounded-xl border border-slate-200 dark:border-[#262636] bg-slate-50 dark:bg-[#0E0E15] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#6C5CE7] resize-none"
          />
          <button
            onClick={handleSend}
            disabled={!inputText.trim()}
            aria-label="Send message"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#6C5CE7] hover:bg-[#5E4EDB] disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* One-Tap AI Cleanup & Injection Proof Tests */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#22222E] bg-white dark:bg-[#15151E] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Test AI Cleanup & Auto-Inject Samples
          </span>
          {injectStatus === 'injected' && (
            <span className="text-xs font-semibold text-[#35C98A] flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> Injected
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_PHRASES.map((sample) => (
            <button
              key={sample.label}
              onClick={() => handleSampleInjection(sample.raw)}
              disabled={injectStatus !== 'idle'}
              className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-[#262636] bg-slate-50 dark:bg-[#1A1A26] hover:border-[#6C5CE7] text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              {injectStatus === 'polishing' || injectStatus === 'injecting' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#6C5CE7]" />
              ) : (
                <Wand2 className="w-3.5 h-3.5 text-[#8B7CFF]" />
              )}
              <span>{sample.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

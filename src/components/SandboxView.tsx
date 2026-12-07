import React, { useState } from 'react';
import { UserSettings, DictionaryWord, Snippet } from '../types';
import { Smartphone, Send, Mic, Sparkles, Check, Paperclip, Smile, Image, CornerDownLeft, RefreshCw } from 'lucide-react';

interface SandboxViewProps {
  settings: UserSettings;
  dictionary: DictionaryWord[];
  snippets: Snippet[];
  onSaveDictation: (record: any) => void;
  darkMode: boolean;
}

export const SandboxView: React.FC<SandboxViewProps> = ({
  settings,
  dictionary,
  snippets,
  onSaveDictation,
  darkMode,
}) => {
  const [selectedApp, setSelectedApp] = useState<'whatsapp' | 'gmail' | 'docs' | 'chatgpt' | 'instagram'>('whatsapp');
  const [inputText, setInputText] = useState('');
  const [isSimulatingVoice, setIsSimulatingVoice] = useState(false);
  const [simulationStep, setSimulationStep] = useState<'idle' | 'listening' | 'processing' | 'success'>('idle');

  const apps = [
    { id: 'whatsapp', name: 'WhatsApp', icon: '💬', color: 'bg-emerald-600', placeholder: 'Type a message...' },
    { id: 'gmail', name: 'Gmail', icon: '✉️', color: 'bg-red-600', placeholder: 'Compose email...' },
    { id: 'docs', name: 'Google Docs', icon: '📄', color: 'bg-blue-600', placeholder: 'Start typing your document...' },
    { id: 'chatgpt', name: 'ChatGPT', icon: '🤖', color: 'bg-teal-600', placeholder: 'Message ChatGPT...' },
    { id: 'instagram', name: 'Instagram', icon: '📸', color: 'bg-pink-600', placeholder: 'Message...' },
  ];

  const currentApp = apps.find(a => a.id === selectedApp) || apps[0];

  const sampleVoiceInputs = [
    "Hey bhai, mujhe kal ek important meeting attend karni hai, so please remind me.",
    "I want to create a new product feature with fast performance and good battery life.",
    "My budget is 50,000. No, sorry, 40,000 rupees for the laptop.",
    "Please send my email to the client right away.",
    "Let's meet tomorrow at 5 PM, actually make that 6 PM."
  ];

  const handleRunVoiceSimulation = async () => {
    if (isSimulatingVoice) return;
    setIsSimulatingVoice(true);
    setSimulationStep('listening');

    setTimeout(async () => {
      setSimulationStep('processing');
      const randomInput = sampleVoiceInputs[Math.floor(Math.random() * sampleVoiceInputs.length)];

      try {
        const response = await fetch('/api/cleanup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            transcript: randomInput,
            language: settings.preferredLanguage,
            intensity: settings.cleanupIntensity,
            style: settings.preferredStyle,
            customDictionary: dictionary,
            snippets: snippets,
          }),
        });

        const data = await response.json();
        const finalText = data.success ? data.cleaned : randomInput;

        setInputText(prev => (prev ? prev + ' ' + finalText : finalText));
        setSimulationStep('success');

        onSaveDictation({
          transcript: randomInput,
          finalText: finalText,
          language: settings.preferredLanguage,
          wordCount: finalText.split(/\s+/).length,
          durationSeconds: 4,
          appSource: currentApp.name,
          styleUsed: settings.preferredStyle,
        });

        setTimeout(() => setSimulationStep('idle'), 2500);
      } catch (err) {
        console.error(err);
        setInputText(prev => (prev ? prev + ' ' + randomInput : randomInput));
        setSimulationStep('success');
        setTimeout(() => setSimulationStep('idle'), 2500);
      } finally {
        setIsSimulatingVoice(false);
      }
    }, 2000);
  };

  return (
    <div className={`p-8 space-y-8 max-w-6xl mx-auto ${darkMode ? 'text-white' : 'text-slate-900'}`}>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Android App Integration Sandbox</h1>
          <p className="text-sm text-slate-400">Test how FLOW floating bubble seamlessly inserts AI-polished text into third-party apps.</p>
        </div>

        {/* App Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          {apps.map((app) => (
            <button
              key={app.id}
              onClick={() => setSelectedApp(app.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-2 transition-all ${
                selectedApp === app.id
                  ? 'bg-[#6C5CE7] text-white shadow-lg shadow-[#6C5CE7]/30'
                  : darkMode
                  ? 'bg-[#17171F] text-slate-300 hover:bg-[#20202A]'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span>{app.icon}</span>
              <span>{app.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Simulated Phone Mockup */}
      <div className="flex justify-center">
        <div className="w-full max-w-md rounded-[40px] bg-slate-950 p-4 shadow-2xl border-4 border-slate-800 relative">
          {/* Phone Speaker Notch */}
          <div className="absolute top-4 left-1/2 -translate-x-1/2 w-32 h-4 bg-slate-900 rounded-full z-20 flex items-center justify-center">
            <div className="w-12 h-1 bg-slate-800 rounded-full"></div>
          </div>

          {/* Phone Screen Container */}
          <div className={`rounded-[32px] overflow-hidden flex flex-col h-[640px] relative ${darkMode ? 'bg-[#0B0B10] text-white' : 'bg-slate-50 text-slate-900'}`}>
            
            {/* App Header Bar */}
            <div className={`p-4 pt-8 flex items-center justify-between border-b ${currentApp.color} text-white`}>
              <div className="flex items-center gap-2 font-semibold">
                <span>{currentApp.icon}</span>
                <span>{currentApp.name}</span>
              </div>
              <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">Online</span>
            </div>

            {/* App Chat / Document Area */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3">
              <div className="flex justify-start">
                <div className={`p-3 rounded-2xl text-xs max-w-[80%] ${darkMode ? 'bg-[#17171F] text-slate-300' : 'bg-slate-200 text-slate-800'}`}>
                  Hey! Did you test the FLOW voice typing assistant yet?
                </div>
              </div>
              <div className="flex justify-end">
                <div className="p-3 rounded-2xl text-xs max-w-[80%] bg-[#6C5CE7] text-white">
                  Yes! It cleans fillers and formats automatically.
                </div>
              </div>
              {inputText && (
                <div className="flex justify-end">
                  <div className="p-3 rounded-2xl text-xs max-w-[80%] bg-[#6C5CE7] text-white font-medium animate-fadeIn">
                    {inputText}
                  </div>
                </div>
              )}
            </div>

            {/* Simulated Input Field Bar */}
            <div className={`p-3 border-t flex items-center gap-2 relative ${darkMode ? 'bg-[#17171F] border-[#20202A]' : 'bg-white border-slate-200'}`}>
              <Smile className="w-5 h-5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={currentApp.placeholder}
                className="flex-1 bg-transparent text-xs outline-none"
              />
              <Paperclip className="w-5 h-5 text-slate-400 shrink-0" />
              <button
                onClick={() => setInputText('')}
                className="p-1.5 rounded-full bg-[#6C5CE7] text-white hover:opacity-90"
              >
                <Send className="w-3.5 h-3.5" />
              </button>

              {/* FLOW Floating Bubble hovering right above input */}
              <div
                onClick={handleRunVoiceSimulation}
                className={`absolute -top-14 right-4 z-30 cursor-pointer flex items-center gap-2 px-3.5 py-2 rounded-full shadow-xl transition-all transform active:scale-95 ${
                  simulationStep === 'listening'
                    ? 'bg-[#FF5C78] text-white animate-pulse ring-4 ring-[#FF5C78]/30'
                    : simulationStep === 'processing'
                    ? 'bg-gradient-to-r from-[#6C5CE7] to-[#8B7CFF] text-white animate-spin'
                    : simulationStep === 'success'
                    ? 'bg-[#35C98A] text-white'
                    : 'bg-gradient-to-r from-[#6C5CE7] to-[#8B7CFF] text-white hover:scale-105'
                }`}
              >
                <Mic className="w-4 h-4 animate-pulse" />
                <span className="text-xs font-bold">
                  {simulationStep === 'listening' && 'Listening...'}
                  {simulationStep === 'processing' && 'AI Cleaning...'}
                  {simulationStep === 'success' && 'Inserted!'}
                  {simulationStep === 'idle' && 'FLOW Dictate'}
                </span>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

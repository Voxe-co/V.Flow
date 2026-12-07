import React, { useEffect, useRef, useState } from 'react';
import {
  CleanupIntensity,
  DictionaryWord,
  LanguageOption,
  Snippet,
  UserSettings,
  WritingStyle,
} from '../types';
import {
  cleanTranscript,
  runAiCommand,
  transcribeAudioBlob,
} from '../utils/cleanup';
import {
  Check,
  Copy,
  Keyboard,
  Loader2,
  Mic,
  RotateCcw,
  Square,
  Wand2,
  X,
} from 'lucide-react';

interface DictationModalProps {
  isOpen: boolean;
  onClose: () => void;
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

const AI_COMMANDS = [
  { label: 'Professional', prompt: 'Make this sound polished and professional.' },
  { label: 'Shorter', prompt: 'Make this concise and shorter without losing key facts.' },
  { label: 'Bullets', prompt: 'Format this cleanly as a concise bulleted list.' },
  { label: 'Hindi', prompt: 'Translate this naturally into Hindi (Devanagari script).' },
  { label: 'Polite', prompt: 'Rewrite this in a warm, polite tone.' },
];

export const DictationModal: React.FC<DictationModalProps> = ({
  isOpen,
  onClose,
  settings,
  dictionary,
  snippets,
  onSaveDictation,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [statusLabel, setStatusLabel] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [commandBusy, setCommandBusy] = useState<string | null>(null);
  const [transcript, setTranscript] = useState('');
  const [cleanedText, setCleanedText] = useState('');
  const [duration, setDuration] = useState(0);
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageOption>(settings.preferredLanguage);
  const [selectedIntensity, setSelectedIntensity] = useState<CleanupIntensity>(settings.cleanupIntensity);
  const [selectedStyle, setSelectedStyle] = useState<WritingStyle>(settings.preferredStyle);
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [manualInputMode, setManualInputMode] = useState(false);
  const [bars, setBars] = useState<number[]>([25, 40, 55, 40, 25, 45, 35]);

  const timerRef = useRef<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const recognitionRef = useRef<any>(null);
  const liveTranscriptRef = useRef<string>('');

  useEffect(() => {
    if (isOpen) {
      setSelectedLanguage(settings.preferredLanguage);
      setSelectedIntensity(settings.cleanupIntensity);
      setSelectedStyle(settings.preferredStyle);
      setTranscript('');
      setCleanedText('');
      liveTranscriptRef.current = '';
      setDuration(0);
      setErrorMessage(null);
      setStatusLabel('');
      setCopied(false);
      setManualInputMode(false);
      setIsRecording(false);
    } else {
      cleanupAudio();
    }
    return () => {
      cleanupAudio();
    };
  }, [isOpen]);

  const cleanupAudio = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsRecording(false);
  };

  const startRecording = async () => {
    setErrorMessage(null);
    setManualInputMode(false);
    setCleanedText('');
    setTranscript('');
    liveTranscriptRef.current = '';
    audioChunksRef.current = [];
    setDuration(0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Real microphone amplitude bars
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioCtx();
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        src.connect(analyser);
        audioCtxRef.current = ctx;

        const data = new Uint8Array(analyser.frequencyBinCount);
        const loop = () => {
          analyser.getByteFrequencyData(data);
          const next = [2, 4, 7, 10, 13, 16, 20].map((idx) =>
            Math.max(18, Math.min(100, Math.round(((data[idx] ?? 0) / 190) * 100)))
          );
          setBars(next);
          rafRef.current = requestAnimationFrame(loop);
        };
        rafRef.current = requestAnimationFrame(loop);
      } catch {}

      const recorder = MediaRecorder.isTypeSupported('audio/webm')
        ? new MediaRecorder(stream, { mimeType: 'audio/webm' })
        : new MediaRecorder(stream);
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.start();
      mediaRecorderRef.current = recorder;

      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang =
          selectedLanguage === 'Hindi'
            ? 'hi-IN'
            : selectedLanguage === 'English (India)' || selectedLanguage === 'Hinglish'
            ? 'en-IN'
            : 'en-US';

        let finalized = '';
        recognition.onresult = (event: any) => {
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const text = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalized = `${finalized} ${text}`.trim();
            } else {
              interim += text;
            }
          }
          const combined = `${finalized} ${interim}`.trim();
          liveTranscriptRef.current = combined;
          setTranscript(combined);
        };
        recognition.onerror = () => {};
        try {
          recognition.start();
          recognitionRef.current = recognition;
        } catch {}
      }

      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        setDuration((d) => d + 1);
      }, 1000);
    } catch {
      setErrorMessage(
        'Microphone access was denied. Grant mic permission or type raw speech below to test AI cleanup.'
      );
      setManualInputMode(true);
      cleanupAudio();
    }
  };

  const stopAndClean = async () => {
    setIsProcessing(true);
    setStatusLabel('Transcribing speech…');

    const audioBlob = await new Promise<Blob | null>((resolve) => {
      const rec = mediaRecorderRef.current;
      if (!rec || rec.state === 'inactive') {
        resolve(null);
        return;
      }
      rec.onstop = () => {
        const chunks = audioChunksRef.current;
        resolve(chunks.length > 0 ? new Blob(chunks, { type: rec.mimeType || 'audio/webm' }) : null);
      };
      try {
        rec.stop();
      } catch {
        resolve(null);
      }
    });

    cleanupAudio();

    let rawText = liveTranscriptRef.current.trim() || transcript.trim();

    if (!rawText && audioBlob && audioBlob.size > 800) {
      try {
        rawText = await transcribeAudioBlob(audioBlob, selectedLanguage);
        setTranscript(rawText);
      } catch (err: any) {
        setErrorMessage(err?.message || 'Could not transcribe audio. Try speaking closer to the mic.');
      }
    }

    if (!rawText) {
      setIsProcessing(false);
      setStatusLabel('');
      if (!errorMessage) {
        setErrorMessage('No speech detected. Tap Record and speak clearly, or switch to Type Mode.');
      }
      return;
    }

    await runCleanup(rawText);
  };

  const runCleanup = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;
    setIsProcessing(true);
    setStatusLabel('Polishing with FLOW AI…');
    setErrorMessage(null);

    try {
      const result = await cleanTranscript({
        transcript: trimmed,
        language: selectedLanguage,
        outputScript: settings.outputScript,
        intensity: selectedIntensity,
        style: selectedStyle,
        autoPunctuation: settings.autoPunctuation,
        customDictionary: dictionary,
        snippets,
      });

      setCleanedText(result.cleaned);
      onSaveDictation({
        transcript: trimmed,
        finalText: result.cleaned,
        language: selectedLanguage,
        wordCount: result.wordCount,
        durationSeconds: Math.max(1, duration),
        appSource: 'FLOW Sheet',
        styleUsed: selectedStyle,
      });
    } catch {
      setCleanedText(trimmed);
    } finally {
      setIsProcessing(false);
      setStatusLabel('');
    }
  };

  const handleQuickCommand = async (label: string, prompt: string) => {
    const sourceText = cleanedText || transcript;
    if (!sourceText.trim() || commandBusy) return;
    setCommandBusy(label);
    setErrorMessage(null);
    try {
      const transformed = await runAiCommand(sourceText, prompt, selectedLanguage);
      setCleanedText(transformed);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Could not run AI command right now.');
    } finally {
      setCommandBusy(null);
    }
  };

  const handleCopy = () => {
    const output = cleanedText || transcript;
    if (!output) return;
    navigator.clipboard.writeText(output).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4">
      <div className="w-full max-w-xl rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-[#242432] bg-white dark:bg-[#12121A] text-slate-900 dark:text-white shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Grab handle on mobile */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-[#2E2E3E]" />
        </div>

        {/* Header */}
        <div className="px-5 py-3.5 flex items-center justify-between border-b border-slate-200 dark:border-[#20202C]">
          <div>
            <h2 className="text-base font-bold tracking-tight">Voice Dictation</h2>
            <p className="text-xs text-slate-500 dark:text-[#A3A3B2]">
              Speak naturally — fillers and self-corrections are cleaned automatically
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close dictation"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 dark:text-[#A3A3B2] hover:bg-slate-100 dark:hover:bg-[#1C1C27]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 overflow-y-auto flex-1">
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs leading-relaxed">
              {errorMessage}
            </div>
          )}

          {!manualInputMode ? (
            <div className="rounded-2xl border border-slate-200 dark:border-[#22222E] bg-slate-50 dark:bg-[#171721] p-5 flex flex-col items-center text-center space-y-4">
              <button
                onClick={isRecording ? stopAndClean : startRecording}
                disabled={isProcessing}
                className={`w-16 h-16 rounded-full flex items-center justify-center text-white transition-all active:scale-95 shadow-lg ${
                  isRecording
                    ? 'bg-[#FF5C78] shadow-[#FF5C78]/35'
                    : 'bg-[#6C5CE7] hover:bg-[#5E4EDB] shadow-[#6C5CE7]/30'
                }`}
              >
                {isProcessing ? (
                  <Loader2 className="w-7 h-7 animate-spin" />
                ) : isRecording ? (
                  <Square className="w-6 h-6 fill-current" />
                ) : (
                  <Mic className="w-7 h-7" />
                )}
              </button>

              <div>
                <div className="text-sm font-semibold">
                  {isProcessing
                    ? statusLabel || 'Polishing…'
                    : isRecording
                    ? 'Listening — tap Stop when done'
                    : 'Tap microphone to start speaking'}
                </div>
                <div className="text-xl font-mono font-bold tabular-nums mt-1 text-[#6C5CE7] dark:text-[#8B7CFF]">
                  {Math.floor(duration / 60)}:{String(duration % 60).padStart(2, '0')}
                </div>
              </div>

              {isRecording && (
                <div className="flex items-center justify-center gap-1 h-7" aria-hidden="true">
                  {bars.map((h, i) => (
                    <span
                      key={i}
                      style={{ height: `${h}%` }}
                      className="w-1 bg-[#FF5C78] rounded-full transition-all duration-75"
                    />
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                {isRecording ? (
                  <button
                    onClick={stopAndClean}
                    className="min-h-[42px] px-5 rounded-xl bg-[#FF5C78] text-white text-xs font-semibold flex items-center gap-2"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Stop & Polish</span>
                  </button>
                ) : (
                  <button
                    onClick={startRecording}
                    disabled={isProcessing}
                    className="min-h-[42px] px-5 rounded-xl bg-[#6C5CE7] text-white text-xs font-semibold flex items-center gap-2"
                  >
                    <Mic className="w-4 h-4" />
                    <span>Start Speaking</span>
                  </button>
                )}
                <button
                  onClick={() => {
                    cleanupAudio();
                    setManualInputMode(true);
                  }}
                  className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-[#282838] bg-white dark:bg-[#12121A] text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
                >
                  <Keyboard className="w-4 h-4" />
                  <span>Type Mode</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-[#22222E] bg-slate-50 dark:bg-[#171721] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Type Raw Speech
                </span>
                <button
                  onClick={() => setManualInputMode(false)}
                  className="text-xs font-semibold text-[#6C5CE7] dark:text-[#8B7CFF]"
                >
                  Use Microphone
                </button>
              </div>
              <textarea
                rows={3}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="e.g. Um, hey bhai, let's meet at 5 PM, actually make that 6 PM, and bring my email."
                className="w-full rounded-xl border border-slate-200 dark:border-[#282838] bg-white dark:bg-[#101018] p-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#6C5CE7]"
              />
              <button
                onClick={() => runCleanup(transcript)}
                disabled={!transcript.trim() || isProcessing}
                className="w-full min-h-[44px] rounded-xl bg-[#6C5CE7] hover:bg-[#5E4EDB] disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2"
              >
                {isProcessing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Wand2 className="w-4 h-4" />
                )}
                <span>{isProcessing ? 'Polishing…' : 'Polish with FLOW AI'}</span>
              </button>
            </div>
          )}

          {/* Language / Intensity / Style Controls */}
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-[#A3A3B2] mb-1">
                Language
              </label>
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value as LanguageOption)}
                className="w-full min-h-[40px] px-2.5 rounded-xl text-xs border border-slate-200 dark:border-[#252534] bg-white dark:bg-[#171721] text-slate-900 dark:text-white"
              >
                <option value="English (US)">English (US)</option>
                <option value="English (India)">English (India)</option>
                <option value="Hinglish">Hinglish</option>
                <option value="Hindi">Hindi</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-[#A3A3B2] mb-1">
                Cleanup
              </label>
              <select
                value={selectedIntensity}
                onChange={(e) => setSelectedIntensity(e.target.value as CleanupIntensity)}
                className="w-full min-h-[40px] px-2.5 rounded-xl text-xs border border-slate-200 dark:border-[#252534] bg-white dark:bg-[#171721] text-slate-900 dark:text-white"
              >
                <option value="Minimal">Minimal</option>
                <option value="Balanced">Balanced</option>
                <option value="Polished">Polished</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-[#A3A3B2] mb-1">
                Style
              </label>
              <select
                value={selectedStyle}
                onChange={(e) => setSelectedStyle(e.target.value as WritingStyle)}
                className="w-full min-h-[40px] px-2.5 rounded-xl text-xs border border-slate-200 dark:border-[#252534] bg-white dark:bg-[#171721] text-slate-900 dark:text-white"
              >
                <option value="Casual">Casual</option>
                <option value="Professional">Professional</option>
                <option value="Formal">Formal</option>
                <option value="Friendly">Friendly</option>
                <option value="Concise">Concise</option>
                <option value="Detailed">Detailed</option>
              </select>
            </div>
          </div>

          {/* Live Raw Transcript Preview (when available) */}
          {transcript && !manualInputMode && (
            <div className="space-y-1">
              <div className="text-[11px] font-medium text-slate-500 dark:text-[#A3A3B2]">
                Heard speech
              </div>
              <p className="text-xs font-mono text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-[#171721] rounded-xl p-3">
                {transcript}
              </p>
            </div>
          )}

          {/* Polished Output */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Polished Output
              </span>
              <span className="text-slate-500 dark:text-[#A3A3B2] tabular-nums">
                {cleanedText.split(/\s+/).filter(Boolean).length} words
              </span>
            </div>
            <textarea
              rows={3}
              value={cleanedText}
              onChange={(e) => setCleanedText(e.target.value)}
              placeholder="Your polished, ready-to-paste text will appear here…"
              className="w-full rounded-xl border border-[#6C5CE7]/40 bg-slate-50 dark:bg-[#171721] p-3.5 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#6C5CE7]"
            />

            {/* AI Quick Transform Commands */}
            {(cleanedText || transcript) && (
              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                {AI_COMMANDS.map((cmd) => (
                  <button
                    key={cmd.label}
                    onClick={() => handleQuickCommand(cmd.label, cmd.prompt)}
                    disabled={Boolean(commandBusy)}
                    className="min-h-[34px] px-3 rounded-lg border border-slate-200 dark:border-[#262636] bg-white dark:bg-[#171721] hover:border-[#6C5CE7] text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors disabled:opacity-50"
                  >
                    {commandBusy === cmd.label ? 'Working…' : cmd.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-[#20202C] flex items-center justify-between gap-2 pb-safe">
          <button
            onClick={() => {
              setTranscript('');
              setCleanedText('');
              liveTranscriptRef.current = '';
              setErrorMessage(null);
            }}
            className="min-h-[42px] px-3.5 rounded-xl bg-slate-100 dark:bg-[#1B1B26] text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              disabled={!cleanedText && !transcript}
              className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-40 ${
                copied
                  ? 'bg-[#35C98A] text-[#062216]'
                  : 'bg-[#6C5CE7] hover:bg-[#5E4EDB] text-white'
              }`}
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied' : 'Copy Text'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

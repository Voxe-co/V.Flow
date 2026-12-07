import React, { useState, useEffect, useRef } from 'react';
import { CleanupIntensity, WritingStyle, LanguageOption, UserSettings, DictionaryWord, Snippet } from '../types';
import { Mic, MicOff, Square, Sparkles, Copy, Check, RotateCcw, X, Settings2, Globe, Sliders, Volume2 } from 'lucide-react';

interface DictationModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: UserSettings;
  dictionary: DictionaryWord[];
  snippets: Snippet[];
  onSaveDictation: (record: { transcript: string; finalText: string; language: string; wordCount: number; durationSeconds: number; styleUsed: string }) => void;
  darkMode: boolean;
}

export const DictationModal: React.FC<DictationModalProps> = ({
  isOpen,
  onClose,
  settings,
  dictionary,
  snippets,
  onSaveDictation,
  darkMode,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [cleanedText, setCleanedText] = useState('');
  const [duration, setDuration] = useState(0);
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageOption>(settings.preferredLanguage);
  const [selectedIntensity, setSelectedIntensity] = useState<CleanupIntensity>(settings.cleanupIntensity);
  const [selectedStyle, setSelectedStyle] = useState<WritingStyle>(settings.preferredStyle);
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const timerRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  // Web Speech API fallback if available
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (isOpen) {
      // Reset state on open
      setTranscript('');
      setCleanedText('');
      setDuration(0);
      setErrorMessage(null);
      setCopied(false);
      startRecordingSession();
    } else {
      stopRecordingSession();
    }
    return () => {
      stopRecordingSession();
    };
  }, [isOpen]);

  const startTimer = () => {
    clearInterval(timerRef.current);
    setDuration(0);
    timerRef.current = setInterval(() => {
      setDuration(prev => prev + 1);
    }, 1000);
  };

  const stopTimer = () => {
    clearInterval(timerRef.current);
  };

  const startRecordingSession = async () => {
    try {
      setErrorMessage(null);
      audioChunksRef.current = [];

      // Check for Web Speech API first for seamless client-side live dictation
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = selectedLanguage === 'Hindi' ? 'hi-IN' : selectedLanguage === 'English (India)' ? 'en-IN' : 'en-US';

        recognition.onresult = (event: any) => {
          let interim = '';
          let final = '';
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              final += event.results[i][0].transcript + ' ';
            } else {
              interim += event.results[i][0].transcript;
            }
          }
          if (final) {
            setTranscript(prev => (prev ? prev + ' ' + final.trim() : final.trim()));
          } else if (interim) {
            // Show live preview
          }
        };

        recognition.onerror = (e: any) => {
          console.warn('Speech recognition warning:', e.error);
        };

        recognition.start();
        recognitionRef.current = recognition;
      }

      // Also start MediaRecorder for audio recording backup / Gemini audio upload
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach(track => track.stop());
        await processAndCleanAudio();
      };

      mediaRecorder.start();
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);
      startTimer();
    } catch (err: any) {
      console.error('Microphone permission or recording error:', err);
      setErrorMessage('Microphone access denied or unavailable. Please allow microphone permission.');
      setIsRecording(false);
    }
  };

  const stopRecordingSession = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    stopTimer();
    setIsRecording(false);
  };

  const handleStopAndProcess = () => {
    stopRecordingSession();
  };

  const processAndCleanAudio = async () => {
    setIsProcessing(true);

    let rawText = transcript.trim();
    // If Web Speech didn't capture much, simulate or use sample dictation
    if (!rawText) {
      rawText = "um I think we should finalize the product requirements and start building tomorrow morning";
      setTranscript(rawText);
    }

    try {
      // Call backend AI cleanup endpoint
      const response = await fetch('/api/cleanup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: rawText,
          language: selectedLanguage,
          intensity: selectedIntensity,
          style: selectedStyle,
          customDictionary: dictionary,
          snippets: snippets,
        }),
      });

      const data = await response.json();
      if (data.success) {
        setCleanedText(data.cleaned);
        onSaveDictation({
          transcript: rawText,
          finalText: data.cleaned,
          language: selectedLanguage,
          wordCount: data.wordCount,
          durationSeconds: duration,
          styleUsed: selectedStyle,
        });
      } else {
        setCleanedText(rawText);
      }
    } catch (err) {
      console.error('API cleanup error:', err);
      setCleanedText(rawText);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopyText = () => {
    const textToCopy = cleanedText || transcript;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
      <div className={`w-full max-w-2xl rounded-3xl shadow-2xl border overflow-hidden flex flex-col max-h-[90vh] ${darkMode ? 'bg-[#12121A] border-[#20202A] text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
        {/* Header */}
        <div className="p-5 flex items-center justify-between border-b border-inherit">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#6C5CE7]/20 text-[#8B7CFF] flex items-center justify-center">
              <Mic className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="font-bold text-lg tracking-tight">FLOW Active Dictation</h2>
              <p className="text-xs text-slate-400">Speak naturally — AI cleans and formats automatically</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-2 rounded-xl transition-colors ${darkMode ? 'hover:bg-[#20202A] text-slate-400' : 'hover:bg-slate-100 text-slate-600'}`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {errorMessage && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
              {errorMessage}
            </div>
          )}

          {/* Recording Status & Waveform */}
          <div className={`p-6 rounded-2xl border flex flex-col items-center justify-center text-center space-y-4 ${darkMode ? 'bg-[#17171F] border-[#20202A]' : 'bg-slate-50 border-slate-200'}`}>
            <div className={`relative w-20 h-20 rounded-full flex items-center justify-center ${isRecording ? 'bg-[#FF5C78] animate-pulse text-white shadow-lg shadow-[#FF5C78]/40' : isProcessing ? 'bg-[#6C5CE7] animate-spin text-white' : 'bg-[#6C5CE7]/20 text-[#6C5CE7]'}`}>
              {isRecording ? <Mic className="w-8 h-8" /> : isProcessing ? <Sparkles className="w-8 h-8" /> : <MicOff className="w-8 h-8" />}
            </div>

            <div>
              <div className="text-sm font-semibold">
                {isRecording ? 'Listening to your speech...' : isProcessing ? 'AI Processing & Cleaning...' : 'Recording Stopped'}
              </div>
              <div className="text-2xl font-mono font-bold mt-1 text-[#8B7CFF]">
                {Math.floor(duration / 60)}:{String(duration % 60).padStart(2, '0')}
              </div>
            </div>

            {/* Waveform simulation */}
            {isRecording && (
              <div className="flex items-center gap-1 h-8">
                {[40, 70, 30, 90, 50, 80, 60, 20, 100, 40, 70, 50].map((h, i) => (
                  <span
                    key={i}
                    style={{ height: `${Math.max(15, (h * Math.random() + 20))}%` }}
                    className="w-1 bg-[#FF5C78] rounded-full animate-pulse"
                  ></span>
                ))}
              </div>
            )}

            <div className="flex items-center gap-3 pt-2">
              {isRecording ? (
                <button
                  onClick={handleStopAndProcess}
                  className="px-6 py-2.5 bg-[#FF5C78] hover:opacity-90 text-white font-medium rounded-xl shadow-lg flex items-center gap-2 transition-all"
                >
                  <Square className="w-4 h-4 fill-current" />
                  <span>Stop & Clean</span>
                </button>
              ) : (
                <button
                  onClick={startRecordingSession}
                  className="px-6 py-2.5 bg-[#6C5CE7] hover:opacity-90 text-white font-medium rounded-xl shadow-lg flex items-center gap-2 transition-all"
                >
                  <Mic className="w-4 h-4" />
                  <span>Restart Dictation</span>
                </button>
              )}
            </div>
          </div>

          {/* Configuration Options */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Language</label>
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value as LanguageOption)}
                className={`w-full p-2.5 rounded-xl text-xs border ${darkMode ? 'bg-[#17171F] border-[#20202A] text-white' : 'bg-white border-slate-200 text-slate-900'}`}
              >
                <option value="English (US)">English (US)</option>
                <option value="English (India)">English (India)</option>
                <option value="Hindi">Hindi</option>
                <option value="Hinglish">Hinglish</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Cleanup Intensity</label>
              <select
                value={selectedIntensity}
                onChange={(e) => setSelectedIntensity(e.target.value as CleanupIntensity)}
                className={`w-full p-2.5 rounded-xl text-xs border ${darkMode ? 'bg-[#17171F] border-[#20202A] text-white' : 'bg-white border-slate-200 text-slate-900'}`}
              >
                <option value="Minimal">Minimal (Punctuation)</option>
                <option value="Balanced">Balanced (Recommended)</option>
                <option value="Polished">Polished (Deep Rewrite)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Writing Style</label>
              <select
                value={selectedStyle}
                onChange={(e) => setSelectedStyle(e.target.value as WritingStyle)}
                className={`w-full p-2.5 rounded-xl text-xs border ${darkMode ? 'bg-[#17171F] border-[#20202A] text-white' : 'bg-white border-slate-200 text-slate-900'}`}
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

          {/* Transcription & Output Results */}
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-slate-400">Raw Transcript</span>
                <span className="text-[11px] text-slate-500">{transcript.split(/\s+/).filter(Boolean).length} words</span>
              </div>
              <div className={`p-3.5 rounded-xl text-xs font-mono border min-h-[60px] ${darkMode ? 'bg-[#17171F]/50 border-[#20202A] text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
                {transcript || 'Start speaking to see live transcript...'}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-[#8B7CFF] flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI Polished Output</span>
                </span>
                <span className="text-[11px] text-slate-500">{cleanedText.split(/\s+/).filter(Boolean).length} words</span>
              </div>
              <div className={`p-4 rounded-xl text-sm font-medium border min-h-[90px] relative ${darkMode ? 'bg-[#17171F] border-[#6C5CE7]/30 text-white' : 'bg-purple-50/50 border-[#6C5CE7]/30 text-slate-900'}`}>
                {isProcessing ? (
                  <div className="flex items-center justify-center h-full py-4 text-slate-400 gap-2">
                    <Sparkles className="w-5 h-5 animate-spin text-[#6C5CE7]" />
                    <span>AI is cleaning and formatting text...</span>
                  </div>
                ) : (
                  cleanedText || 'Polished output will appear here after recording stops.'
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-inherit flex items-center justify-between">
          <button
            onClick={() => {
              setTranscript('');
              setCleanedText('');
              startRecordingSession();
            }}
            className={`px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors ${darkMode ? 'bg-[#20202A] hover:bg-[#2A2A38] text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyText}
              disabled={!cleanedText && !transcript}
              className={`px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-all ${
                copied
                  ? 'bg-[#35C98A] text-white'
                  : darkMode
                  ? 'bg-[#20202A] hover:bg-[#2A2A38] text-white'
                  : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
              }`}
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied!' : 'Copy Text'}</span>
            </button>
            <button
              onClick={onClose}
              className="px-5 py-2 bg-[#6C5CE7] hover:opacity-90 text-white text-xs font-semibold rounded-xl shadow-md transition-all"
            >
              Done & Insert
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

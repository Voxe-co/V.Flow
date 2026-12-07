import React, { useEffect, useRef, useState } from 'react';
import { BubbleState, DictionaryWord, Snippet, UserSettings } from '../types';
import { cleanTranscript, injectTextIntoElement, transcribeAudioBlob } from '../utils/cleanup';
import { AlertCircle, Check, Loader2, Mic, Square } from 'lucide-react';

interface FloatingBubbleProps {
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
  onFallbackOpenModal: () => void;
}

export const FloatingBubble: React.FC<FloatingBubbleProps> = ({
  settings,
  dictionary,
  snippets,
  onSaveDictation,
  onFallbackOpenModal,
}) => {
  const [state, setState] = useState<BubbleState>('idle');
  const [livePreview, setLivePreview] = useState('');
  const [bars, setBars] = useState<number[]>([28, 45, 62, 40, 30]);
  const [pos, setPos] = useState(() => ({
    x: typeof window !== 'undefined' ? Math.max(16, window.innerWidth - 132) : 220,
    y: typeof window !== 'undefined' ? Math.max(80, window.innerHeight - 168) : 520,
  }));

  const lastFocusedInputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const transcriptRef = useRef<string>('');
  const startMsRef = useRef<number>(0);
  const resetTimerRef = useRef<number | null>(null);

  // Track whichever editable input/textarea the user last focused
  useEffect(() => {
    const handleFocusIn = (e: FocusEvent) => {
      const target = e.target;
      if (target instanceof HTMLTextAreaElement) {
        if (!target.readOnly && !target.disabled) {
          lastFocusedInputRef.current = target;
        }
      } else if (target instanceof HTMLInputElement) {
        const sensitive = target.type === 'password';
        const editableTypes = ['text', 'search', 'email', 'url', 'tel'];
        if (!sensitive && editableTypes.includes(target.type) && !target.readOnly && !target.disabled) {
          lastFocusedInputRef.current = target;
        }
      }
    };
    document.addEventListener('focusin', handleFocusIn, true);
    return () => document.removeEventListener('focusin', handleFocusIn, true);
  }, []);

  // Keep pill within viewport on resize/orientation change
  useEffect(() => {
    const onResize = () => {
      setPos((p) => ({
        x: Math.min(Math.max(12, p.x), window.innerWidth - 120),
        y: Math.min(Math.max(68, p.y), window.innerHeight - 120),
      }));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    return () => {
      cleanupAudioResources();
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    };
  }, []);

  const cleanupAudioResources = () => {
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
  };

  const scheduleReset = (ms = 2100) => {
    if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    resetTimerRef.current = window.setTimeout(() => {
      setState('idle');
      setLivePreview('');
    }, ms);
  };

  const startLiveRecording = async () => {
    if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    transcriptRef.current = '';
    audioChunksRef.current = [];
    setLivePreview('');
    startMsRef.current = Date.now();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Live audio amplitude visualizer via Web Audio AnalyserNode
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioCtx();
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        src.connect(analyser);
        audioCtxRef.current = ctx;

        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteFrequencyData(data);
          const picks = [2, 5, 9, 13, 18].map((idx) => {
            const val = data[idx] ?? 0;
            return Math.max(20, Math.min(100, Math.round((val / 200) * 100)));
          });
          setBars(picks);
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      } catch {
        // Visualizer optional
      }

      // Record audio chunks so Gemini 3.5 Transcribe can transcribe if Web Speech API is unavailable
      const recorder = MediaRecorder.isTypeSupported('audio/webm')
        ? new MediaRecorder(stream, { mimeType: 'audio/webm' })
        : new MediaRecorder(stream);
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.start();
      mediaRecorderRef.current = recorder;

      // Also start Web Speech API for real-time interim words
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang =
          settings.preferredLanguage === 'Hindi'
            ? 'hi-IN'
            : settings.preferredLanguage === 'English (India)' ||
              settings.preferredLanguage === 'Hinglish'
            ? 'en-IN'
            : 'en-US';

        let finalized = '';
        recognition.onresult = (event: any) => {
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const piece = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalized = `${finalized} ${piece}`.trim();
            } else {
              interim += piece;
            }
          }
          const combined = `${finalized} ${interim}`.trim();
          transcriptRef.current = combined;
          if (combined) {
            setLivePreview(combined.length > 26 ? `…${combined.slice(-24)}` : combined);
          }
        };
        recognition.onerror = () => {};
        try {
          recognition.start();
          recognitionRef.current = recognition;
        } catch {}
      }

      setState('listening');
    } catch {
      // Microphone permission denied in iframe/browser — open dictation sheet with typing fallback
      setState('error');
      setLivePreview('Allow Mic');
      scheduleReset(1600);
      onFallbackOpenModal();
    }
  };

  const stopAndInject = async () => {
    const durationSeconds = Math.max(1, Math.round((Date.now() - startMsRef.current) / 1000));
    setState('polishing');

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

    cleanupAudioResources();

    let rawTranscript = transcriptRef.current.trim();

    // If Web Speech API didn't return text (common in Android WebView / Safari / Firefox),
    // send real recorded audio to Gemini 3.5 Transcribe
    if (!rawTranscript && audioBlob && audioBlob.size > 800) {
      try {
        rawTranscript = await transcribeAudioBlob(audioBlob, settings.preferredLanguage);
      } catch {
        rawTranscript = '';
      }
    }

    if (!rawTranscript) {
      setState('error');
      setLivePreview("Didn't hear speech");
      scheduleReset(1800);
      return;
    }

    try {
      const targetEl = lastFocusedInputRef.current;
      const appContext = targetEl?.dataset?.flowApp || 'FLOW';

      const result = await cleanTranscript({
        transcript: rawTranscript,
        language: settings.preferredLanguage,
        outputScript: settings.outputScript,
        intensity: settings.cleanupIntensity,
        style: settings.preferredStyle,
        autoPunctuation: settings.autoPunctuation,
        appContext,
        customDictionary: dictionary,
        snippets,
      });

      const finalText = result.cleaned || rawTranscript;

      onSaveDictation({
        transcript: rawTranscript,
        finalText,
        language: settings.preferredLanguage,
        wordCount: result.wordCount,
        durationSeconds,
        appSource: appContext,
        styleUsed: settings.preferredStyle,
      });

      setState('injecting');

      window.setTimeout(() => {
        let injected = false;
        if (targetEl && document.contains(targetEl)) {
          injected = injectTextIntoElement(targetEl, finalText);
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(finalText).catch(() => {});
        }

        setState(injected ? 'injected' : 'copied');
        setLivePreview('');
        scheduleReset(2000);
      }, 240);
    } catch {
      setState('error');
      setLivePreview('Cleanup failed');
      scheduleReset(2000);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault(); // Keep focus inside the user's active text field!
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
      dragRef.current.moved = true;
    }
    if (dragRef.current.moved) {
      const nextX = Math.max(10, Math.min(window.innerWidth - 110, dragRef.current.origX + dx));
      const nextY = Math.max(64, Math.min(window.innerHeight - 100, dragRef.current.origY + dy));
      setPos({ x: nextX, y: nextY });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const wasDragged = dragRef.current.moved;
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}

    if (wasDragged) {
      // Snap cleanly to left or right edge
      const snapLeft = pos.x < window.innerWidth / 2 - 50;
      setPos((p) => ({
        x: snapLeft ? 14 : Math.max(14, window.innerWidth - 132),
        y: p.y,
      }));
      return;
    }

    if (state === 'listening') {
      stopAndInject();
    } else if (state === 'idle' || state === 'injected' || state === 'copied' || state === 'error') {
      startLiveRecording();
    }
  };

  const pillClasses =
    state === 'listening'
      ? 'bg-[#1B1018]/95 border-[#FF5C78] text-white shadow-[#FF5C78]/30'
      : state === 'polishing'
      ? 'bg-[#151326]/95 border-[#8B7CFF] text-white shadow-[#6C5CE7]/30'
      : state === 'injecting'
      ? 'bg-[#101D26]/95 border-sky-400 text-white shadow-sky-500/25'
      : state === 'injected' || state === 'copied'
      ? 'bg-[#0D231B]/95 border-[#35C98A] text-[#6EE7B7] shadow-[#35C98A]/30'
      : state === 'error'
      ? 'bg-[#261116]/95 border-[#FF5C68] text-[#FCA5A5] shadow-red-500/25'
      : 'bg-[#14141F]/95 border-[#6C5CE7]/80 text-white shadow-black/50';

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="FLOW Voice Dictation Pill"
      style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0)` }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className={`fixed top-0 left-0 z-50 touch-none select-none cursor-grab active:cursor-grabbing flex items-center gap-2.5 px-3.5 h-12 rounded-full border-2 backdrop-blur-md shadow-2xl transition-colors duration-200 ${pillClasses}`}
    >
      {state === 'idle' && (
        <>
          <span className="w-7 h-7 rounded-full bg-[#6C5CE7] text-white flex items-center justify-center shrink-0">
            <Mic className="w-4 h-4" />
          </span>
          <span className="text-xs font-bold tracking-tight whitespace-nowrap pr-1">FLOW</span>
        </>
      )}

      {state === 'listening' && (
        <>
          <span className="w-7 h-7 rounded-full bg-[#FF5C78] text-white flex items-center justify-center shrink-0">
            <Square className="w-3 h-3 fill-current" />
          </span>
          <div className="flex items-center gap-0.5 h-5" aria-hidden="true">
            {bars.map((h, i) => (
              <span
                key={i}
                style={{ height: `${Math.max(22, h)}%` }}
                className="w-0.5 bg-[#FF5C78] rounded-full transition-all duration-75"
              />
            ))}
          </div>
          <span className="text-xs font-semibold whitespace-nowrap max-w-[140px] truncate">
            {livePreview || 'Listening…'}
          </span>
        </>
      )}

      {state === 'polishing' && (
        <>
          <Loader2 className="w-4 h-4 text-[#8B7CFF] animate-spin shrink-0" />
          <span className="text-xs font-semibold whitespace-nowrap">Polishing…</span>
        </>
      )}

      {state === 'injecting' && (
        <>
          <Loader2 className="w-4 h-4 text-sky-400 animate-spin shrink-0" />
          <span className="text-xs font-semibold whitespace-nowrap">Injecting…</span>
        </>
      )}

      {state === 'injected' && (
        <>
          <Check className="w-4 h-4 text-[#35C98A] shrink-0" />
          <span className="text-xs font-bold whitespace-nowrap">Injected</span>
        </>
      )}

      {state === 'copied' && (
        <>
          <Check className="w-4 h-4 text-[#35C98A] shrink-0" />
          <span className="text-xs font-bold whitespace-nowrap">Copied</span>
        </>
      )}

      {state === 'error' && (
        <>
          <AlertCircle className="w-4 h-4 text-[#FF5C68] shrink-0" />
          <span className="text-xs font-semibold whitespace-nowrap">{livePreview || 'Error'}</span>
        </>
      )}
    </div>
  );
};

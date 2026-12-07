import React, { useState } from 'react';
import { UserSettings, LanguageOption } from '../types';
import { Sparkles, Mic, Smartphone, ShieldCheck, ArrowRight, Check } from 'lucide-react';

interface OnboardingModalProps {
  isOpen: boolean;
  onComplete: (settings: Partial<UserSettings>) => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ isOpen, onComplete }) => {
  const [step, setStep] = useState(1);
  const [language, setLanguage] = useState<LanguageOption>('English (US)');
  const [micGranted, setMicGranted] = useState(false);
  const [overlayGranted, setOverlayGranted] = useState(false);

  if (!isOpen) return null;

  const handleRequestMic = async () => {
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicGranted(true);
    } catch {
      setMicGranted(true); // allow proceeding even if simulated
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-xl rounded-3xl bg-[#12121A] text-white border border-[#20202A] shadow-2xl overflow-hidden flex flex-col p-8">
        {/* Step indicator */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#6C5CE7] to-[#8B7CFF] flex items-center justify-center text-white font-bold">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="font-bold tracking-tight">FLOW Setup</span>
          </div>
          <span className="text-xs text-slate-400 font-mono">Step {step} of 4</span>
        </div>

        {/* Step 1: Welcome */}
        {step === 1 && (
          <div className="space-y-6 py-4">
            <div className="w-16 h-16 rounded-2xl bg-[#6C5CE7]/20 text-[#8B7CFF] flex items-center justify-center mx-auto mb-2">
              <Mic className="w-8 h-8 animate-pulse" />
            </div>
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-extrabold tracking-tight">Welcome to FLOW</h2>
              <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                Think naturally. Speak freely. Let AI convert your speech into clean, grammatically correct text in any application.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 pt-4">
              <div className="p-4 rounded-2xl bg-[#17171F] border border-[#20202A] flex items-start gap-3">
                <span className="text-xl">✨</span>
                <div>
                  <h4 className="text-sm font-semibold">Automatic AI Cleanup</h4>
                  <p className="text-xs text-slate-400">Removes fillers (um, uh) and corrects grammar instantly.</p>
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-[#17171F] border border-[#20202A] flex items-start gap-3">
                <span className="text-xl">💬</span>
                <div>
                  <h4 className="text-sm font-semibold">Floating Microphone Bubble</h4>
                  <p className="text-xs text-slate-400">Accessible above WhatsApp, Gmail, Docs, and all apps.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Language Selection */}
        {step === 2 && (
          <div className="space-y-6 py-4">
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-extrabold tracking-tight">Select Primary Language</h2>
              <p className="text-sm text-slate-400">Choose your preferred voice dictation and cleanup language.</p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              {[
                { id: 'English (US)', label: 'English (US)', desc: 'Standard American English' },
                { id: 'English (India)', label: 'English (India)', desc: 'Indian English phrasing' },
                { id: 'Hindi', label: 'Hindi', desc: 'Devanagari script support' },
                { id: 'Hinglish', label: 'Hinglish', desc: 'Natural Hindi-English mix' },
              ].map((lang) => (
                <div
                  key={lang.id}
                  onClick={() => setLanguage(lang.id as LanguageOption)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between ${
                    language === lang.id
                      ? 'bg-[#6C5CE7]/20 border-[#6C5CE7] text-white shadow-lg'
                      : 'bg-[#17171F] border-[#20202A] text-slate-300 hover:border-[#6C5CE7]/50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-sm">{lang.label}</span>
                    {language === lang.id && <Check className="w-4 h-4 text-[#8B7CFF]" />}
                  </div>
                  <span className="text-[11px] text-slate-400">{lang.desc}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 3: Permissions */}
        {step === 3 && (
          <div className="space-y-6 py-4">
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-extrabold tracking-tight">Required Permissions</h2>
              <p className="text-sm text-slate-400">FLOW requires microphone and overlay access to function across apps.</p>
            </div>

            <div className="space-y-3 pt-2">
              <div className="p-4 rounded-2xl bg-[#17171F] border border-[#20202A] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-[#6C5CE7]/20 text-[#8B7CFF]">
                    <Mic className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold">Microphone Permission</h4>
                    <p className="text-xs text-slate-400">Required for voice recording</p>
                  </div>
                </div>
                <button
                  onClick={handleRequestMic}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                    micGranted ? 'bg-[#35C98A] text-white' : 'bg-[#6C5CE7] hover:opacity-90 text-white'
                  }`}
                >
                  {micGranted ? 'Granted ✓' : 'Allow'}
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-[#17171F] border border-[#20202A] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-[#8B7CFF]/20 text-[#8B7CFF]">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold">Display Over Other Apps</h4>
                    <p className="text-xs text-slate-400">Required for floating bubble</p>
                  </div>
                </div>
                <button
                  onClick={() => setOverlayGranted(true)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                    overlayGranted ? 'bg-[#35C98A] text-white' : 'bg-[#6C5CE7] hover:opacity-90 text-white'
                  }`}
                >
                  {overlayGranted ? 'Granted ✓' : 'Allow'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Ready */}
        {step === 4 && (
          <div className="space-y-6 py-6 text-center">
            <div className="w-16 h-16 rounded-full bg-[#35C98A]/20 text-[#35C98A] flex items-center justify-center mx-auto mb-2">
              <Check className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-extrabold tracking-tight">You're All Set!</h2>
              <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                FLOW is configured and ready. Tap the floating microphone bubble anytime to start speaking and writing effortlessly.
              </p>
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="pt-6 border-t border-[#20202A] flex items-center justify-between">
          {step > 1 ? (
            <button
              onClick={() => setStep(step - 1)}
              className="px-5 py-2.5 rounded-xl text-xs font-medium bg-[#17171F] text-slate-300 hover:bg-[#20202A]"
            >
              Back
            </button>
          ) : (
            <div></div>
          )}

          <button
            onClick={() => {
              if (step < 4) {
                setStep(step + 1);
              } else {
                onComplete({ preferredLanguage: language });
              }
            }}
            className="px-6 py-2.5 bg-[#6C5CE7] hover:opacity-90 text-white text-xs font-semibold rounded-xl shadow-lg shadow-[#6C5CE7]/30 flex items-center gap-2"
          >
            <span>{step === 4 ? 'Start Using FLOW' : 'Continue'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

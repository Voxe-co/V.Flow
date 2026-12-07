import React from 'react';
import { WritingStyle, UserSettings } from '../types';
import { Palette, Check, Sparkles, ShieldCheck } from 'lucide-react';

interface StylesViewProps {
  settings: UserSettings;
  updateSettings: (newSettings: Partial<UserSettings>) => void;
  darkMode: boolean;
}

export const StylesView: React.FC<StylesViewProps> = ({
  settings,
  updateSettings,
  darkMode,
}) => {
  const stylesList: { id: WritingStyle; title: string; description: string; example: string }[] = [
    {
      id: 'Casual',
      title: 'Casual & Conversational',
      description: 'Relaxed tone suitable for messaging apps like WhatsApp, Telegram, and Instagram.',
      example: 'Hey, let catch up tomorrow around 5 PM for coffee!'
    },
    {
      id: 'Professional',
      title: 'Professional',
      description: 'Polished tone suitable for workplace Slack messages, emails, and LinkedIn.',
      example: 'Dear team, let us schedule a sync tomorrow at 5:00 PM.'
    },
    {
      id: 'Formal',
      title: 'Formal',
      description: 'Strictly formal and precise language suitable for official reports and correspondence.',
      example: 'Greetings. I cordially invite you to attend the conference tomorrow at 17:00.'
    },
    {
      id: 'Friendly',
      title: 'Friendly & Warm',
      description: 'Warm and enthusiastic tone for social interactions and customer replies.',
      example: 'Hi there! I would love to catch up over coffee tomorrow evening!'
    },
    {
      id: 'Concise',
      title: 'Concise & Direct',
      description: 'Eliminates all fluff and gets straight to the point.',
      example: 'Let us meet tomorrow at 5 PM.'
    },
    {
      id: 'Detailed',
      title: 'Detailed & Comprehensive',
      description: 'Expands notes into well-structured paragraphs with clear explanations.',
      example: 'To align on project milestones, let us schedule a dedicated meeting tomorrow at 5:00 PM.'
    },
  ];

  return (
    <div className={`p-8 space-y-6 max-w-6xl mx-auto ${darkMode ? 'text-white' : 'text-slate-900'}`}>
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Writing Styles & Tones</h1>
        <p className="text-sm text-slate-400">Choose your default writing style or customize how AI formats your dictated text.</p>
      </div>

      {/* Styles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {stylesList.map((style) => {
          const isSelected = settings.preferredStyle === style.id;
          return (
            <div
              key={style.id}
              onClick={() => updateSettings({ preferredStyle: style.id })}
              className={`p-6 rounded-3xl border cursor-pointer transition-all relative flex flex-col justify-between ${
                isSelected
                  ? 'bg-[#6C5CE7]/10 border-[#6C5CE7] shadow-lg shadow-[#6C5CE7]/20 ring-2 ring-[#6C5CE7]/50'
                  : darkMode
                  ? 'bg-[#17171F] border-[#20202A] hover:border-[#6C5CE7]/50'
                  : 'bg-white border-slate-200 hover:border-[#6C5CE7]/50 shadow-sm'
              }`}
            >
              {isSelected && (
                <div className="absolute top-4 right-4 w-6 h-6 rounded-full bg-[#6C5CE7] text-white flex items-center justify-center">
                  <Check className="w-3.5 h-3.5" />
                </div>
              )}

              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className={`p-2 rounded-xl ${isSelected ? 'bg-[#6C5CE7] text-white' : 'bg-slate-500/20 text-slate-300'}`}>
                    <Palette className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-base">{style.title}</h3>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{style.description}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-inherit">
                <span className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Example Output:</span>
                <p className="text-xs italic text-slate-300 font-mono">"{style.example}"</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

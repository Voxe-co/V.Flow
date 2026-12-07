import React from 'react';
import { UserSettings, CleanupIntensity, WritingStyle, LanguageOption } from '../types';
import { Settings as SettingsIcon, Globe, Shield, Sparkles, Sliders, Trash2, Check } from 'lucide-react';

interface SettingsViewProps {
  settings: UserSettings;
  updateSettings: (newSettings: Partial<UserSettings>) => void;
  onClearHistory: () => void;
  darkMode: boolean;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  updateSettings,
  onClearHistory,
  darkMode,
}) => {
  return (
    <div className={`p-8 space-y-8 max-w-4xl mx-auto ${darkMode ? 'text-white' : 'text-slate-900'}`}>
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Application Settings</h1>
        <p className="text-sm text-slate-400">Configure your default voice typing language, AI cleanup intensity, and privacy preferences.</p>
      </div>

      <div className="space-y-6">
        {/* General Preferences */}
        <div className={`p-6 rounded-3xl border space-y-6 ${darkMode ? 'bg-[#17171F] border-[#20202A]' : 'bg-white border-slate-200 shadow-sm'}`}>
          <div className="flex items-center gap-3 border-b pb-4 border-inherit">
            <div className="p-2.5 rounded-2xl bg-[#6C5CE7]/10 text-[#6C5CE7]">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base">General & Language</h3>
              <p className="text-xs text-slate-400">Default language and script settings</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-2">Default Language</label>
              <select
                value={settings.preferredLanguage}
                onChange={(e) => updateSettings({ preferredLanguage: e.target.value as LanguageOption })}
                className={`w-full p-3 rounded-xl text-sm border outline-none ${darkMode ? 'bg-[#12121A] border-[#20202A] text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
              >
                <option value="English (US)">English (US)</option>
                <option value="English (India)">English (India)</option>
                <option value="Hindi">Hindi</option>
                <option value="Hinglish">Hinglish</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-2">Output Script</label>
              <select
                value={settings.outputScript}
                onChange={(e) => updateSettings({ outputScript: e.target.value })}
                className={`w-full p-3 rounded-xl text-sm border outline-none ${darkMode ? 'bg-[#12121A] border-[#20202A] text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
              >
                <option value="Latin / Roman">Latin / Roman</option>
                <option value="Devanagari">Devanagari</option>
                <option value="Automatic">Automatic Detection</option>
              </select>
            </div>
          </div>
        </div>

        {/* AI & Cleanup Preferences */}
        <div className={`p-6 rounded-3xl border space-y-6 ${darkMode ? 'bg-[#17171F] border-[#20202A]' : 'bg-white border-slate-200 shadow-sm'}`}>
          <div className="flex items-center gap-3 border-b pb-4 border-inherit">
            <div className="p-2.5 rounded-2xl bg-[#8B7CFF]/10 text-[#8B7CFF]">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base">AI Cleanup Engine</h3>
              <p className="text-xs text-slate-400">Configure filler removal, punctuation, and default writing style</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-2">Cleanup Intensity</label>
              <select
                value={settings.cleanupIntensity}
                onChange={(e) => updateSettings({ cleanupIntensity: e.target.value as CleanupIntensity })}
                className={`w-full p-3 rounded-xl text-sm border outline-none ${darkMode ? 'bg-[#12121A] border-[#20202A] text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
              >
                <option value="Minimal">Minimal (Punctuation only)</option>
                <option value="Balanced">Balanced (Recommended)</option>
                <option value="Polished">Polished (Deep Rewrite)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-2">Default Writing Style</label>
              <select
                value={settings.preferredStyle}
                onChange={(e) => updateSettings({ preferredStyle: e.target.value as WritingStyle })}
                className={`w-full p-3 rounded-xl text-sm border outline-none ${darkMode ? 'bg-[#12121A] border-[#20202A] text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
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

          <div className="flex items-center justify-between pt-2">
            <div>
              <h4 className="text-sm font-semibold">Automatic Punctuation & Formatting</h4>
              <p className="text-xs text-slate-400">Automatically insert periods, commas, and structure lists</p>
            </div>
            <input
              type="checkbox"
              checked={settings.autoPunctuation}
              onChange={(e) => updateSettings({ autoPunctuation: e.target.checked })}
              className="w-5 h-5 accent-[#6C5CE7] rounded cursor-pointer"
            />
          </div>
        </div>

        {/* Privacy & Data */}
        <div className={`p-6 rounded-3xl border space-y-6 ${darkMode ? 'bg-[#17171F] border-[#20202A]' : 'bg-white border-slate-200 shadow-sm'}`}>
          <div className="flex items-center gap-3 border-b pb-4 border-inherit">
            <div className="p-2.5 rounded-2xl bg-[#35C98A]/10 text-[#35C98A]">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base">Privacy & Local Storage</h3>
              <p className="text-xs text-slate-400">Your data is stored securely and never retained as raw audio</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-semibold">Save Dictation History Locally</h4>
                <p className="text-xs text-slate-400">Keep recent transcripts in local storage for easy reference</p>
              </div>
              <input
                type="checkbox"
                checked={settings.historyEnabled}
                onChange={(e) => updateSettings({ historyEnabled: e.target.checked })}
                className="w-5 h-5 accent-[#6C5CE7] rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-inherit">
              <div>
                <h4 className="text-sm font-semibold text-red-400">Clear All Local History & Data</h4>
                <p className="text-xs text-slate-400">Permanently delete all saved dictations and personal preferences</p>
              </div>
              <button
                onClick={onClearHistory}
                className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-semibold rounded-xl transition-all flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                <span>Clear Data</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { ActiveTab, UserSettings } from '../types';
import { 
  Mic, 
  LayoutDashboard, 
  Smartphone, 
  History, 
  BookOpen, 
  Zap, 
  Palette, 
  BarChart3, 
  Settings, 
  Sparkles,
  Sun,
  Moon
} from 'lucide-react';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  settings: UserSettings;
  updateSettings: (newSettings: Partial<UserSettings>) => void;
  onOpenDictation: () => void;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  settings,
  updateSettings,
  onOpenDictation,
  darkMode,
  setDarkMode,
}) => {
  const navItems = [
    { id: 'dashboard' as ActiveTab, label: 'Home', icon: LayoutDashboard },
    { id: 'sandbox' as ActiveTab, label: 'App Sandbox', icon: Smartphone },
    { id: 'history' as ActiveTab, label: 'History', icon: History },
    { id: 'dictionary' as ActiveTab, label: 'Dictionary', icon: BookOpen },
    { id: 'snippets' as ActiveTab, label: 'Snippets', icon: Zap },
    { id: 'styles' as ActiveTab, label: 'Styles', icon: Palette },
    { id: 'stats' as ActiveTab, label: 'Stats', icon: BarChart3 },
    { id: 'settings' as ActiveTab, label: 'Settings', icon: Settings },
  ];

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className={`hidden md:flex w-64 flex-col border-r ${darkMode ? 'bg-[#0B0B10] border-[#20202A] text-white' : 'bg-white border-slate-200 text-slate-900'} shrink-0 select-none`}>
        {/* Android Status Bar Header Simulation */}
        <div className={`px-4 py-2 text-[11px] font-mono flex items-center justify-between border-b ${darkMode ? 'border-[#20202A] text-slate-500 bg-[#12121A]' : 'border-slate-200 text-slate-400 bg-slate-50'}`}>
          <span>05:43</span>
          <div className="flex items-center gap-1.5 text-[10px]">
            <span>5G</span>
            <span>📶</span>
            <span>🔋 61%</span>
          </div>
        </div>

        {/* Brand Header */}
        <div className="p-5 flex items-center justify-between border-b border-inherit">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#6C5CE7] to-[#8B7CFF] flex items-center justify-center shadow-lg shadow-[#6C5CE7]/30 text-white">
              <Mic className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h1 className="font-bold text-base tracking-tight flex items-center gap-1.5">
                FLOW <span className="text-[10px] bg-[#6C5CE7]/20 text-[#8B7CFF] px-1.5 py-0.5 rounded font-mono">APK</span>
              </h1>
              <p className="text-[11px] text-slate-400">Android Voice Assistant</p>
            </div>
          </div>
          <button
            onClick={() => setDarkMode(!darkMode)}
            className={`p-2 rounded-xl transition-colors ${darkMode ? 'bg-[#17171F] text-yellow-400 hover:bg-[#20202A]' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
            title="Toggle Theme"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* Quick Dictate CTA */}
        <div className="p-4">
          <button
            onClick={onOpenDictation}
            className="w-full py-3 px-4 bg-gradient-to-r from-[#6C5CE7] to-[#8B7CFF] hover:opacity-95 text-white font-medium rounded-2xl shadow-lg shadow-[#6C5CE7]/25 flex items-center justify-center gap-2 transition-all transform active:scale-95"
          >
            <Sparkles className="w-4 h-4" />
            <span>Start Voice Dictation</span>
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#6C5CE7] text-white shadow-md shadow-[#6C5CE7]/20'
                    : darkMode
                    ? 'text-slate-300 hover:bg-[#17171F] hover:text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Footer Info */}
        <div className={`p-4 border-t ${darkMode ? 'border-[#20202A] bg-[#101017]/50' : 'border-slate-200 bg-slate-50'}`}>
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>Bubble Status</span>
            <button
              onClick={() => updateSettings({ snoozed: !settings.snoozed })}
              className={`px-2.5 py-0.5 rounded-full font-medium text-[11px] transition-colors ${
                settings.snoozed ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'
              }`}
            >
              {settings.snoozed ? 'Snoozed' : 'Active'}
            </button>
          </div>
          <div className="text-[11px] text-slate-500">
            Language: <span className="text-slate-300 font-medium">{settings.preferredLanguage}</span>
          </div>
        </div>
      </aside>

      {/* Mobile Top App Bar */}
      <div className={`md:hidden flex flex-col border-b ${darkMode ? 'bg-[#0B0B10] border-[#20202A] text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
        {/* Android Status Bar */}
        <div className={`px-4 py-1.5 text-[11px] font-mono flex items-center justify-between ${darkMode ? 'bg-[#12121A] text-slate-500' : 'bg-slate-100 text-slate-500'}`}>
          <span>05:43</span>
          <div className="flex items-center gap-1.5 text-[10px]">
            <span>5G</span>
            <span>📶</span>
            <span>🔋 61%</span>
          </div>
        </div>
        <div className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#6C5CE7] to-[#8B7CFF] flex items-center justify-center text-white shadow-md">
              <Mic className="w-4 h-4 animate-pulse" />
            </div>
            <div>
              <h1 className="font-bold text-sm tracking-tight">FLOW Voice Assistant</h1>
              <p className="text-[10px] text-slate-400">Android Native App Mode</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`p-2 rounded-xl ${darkMode ? 'bg-[#17171F] text-yellow-400' : 'bg-slate-100 text-slate-600'}`}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={onOpenDictation}
              className="p-2.5 rounded-xl bg-[#6C5CE7] text-white shadow-md"
            >
              <Sparkles className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className={`md:hidden fixed bottom-0 left-0 right-0 z-40 border-t flex items-center justify-around p-2 ${darkMode ? 'bg-[#12121A]/95 backdrop-blur-md border-[#20202A] text-white' : 'bg-white/95 backdrop-blur-md border-slate-200 text-slate-900'}`}>
        {[
          { id: 'dashboard' as ActiveTab, label: 'Home', icon: LayoutDashboard },
          { id: 'sandbox' as ActiveTab, label: 'Sandbox', icon: Smartphone },
          { id: 'history' as ActiveTab, label: 'History', icon: History },
          { id: 'dictionary' as ActiveTab, label: 'Dict', icon: BookOpen },
          { id: 'settings' as ActiveTab, label: 'Settings', icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-all ${
                isActive ? 'text-[#8B7CFF] font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px]">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};

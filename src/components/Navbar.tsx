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
  const bottomNavItems = [
    { id: 'dashboard' as ActiveTab, label: 'Home', icon: LayoutDashboard },
    { id: 'sandbox' as ActiveTab, label: 'Apps', icon: Smartphone },
    { id: 'history' as ActiveTab, label: 'History', icon: History },
    { id: 'dictionary' as ActiveTab, label: 'Dict', icon: BookOpen },
    { id: 'settings' as ActiveTab, label: 'Settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Top App Bar */}
      <header className={`sticky top-0 z-40 flex items-center justify-between px-4 py-3 border-b shadow-sm select-none ${darkMode ? 'bg-[#0B0B10]/95 backdrop-blur-md border-[#20202A] text-white' : 'bg-white/95 backdrop-blur-md border-slate-200 text-slate-900'}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#6C5CE7] to-[#8B7CFF] flex items-center justify-center text-white shadow-lg shadow-[#6C5CE7]/30">
            <Mic className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h1 className="font-extrabold text-base tracking-tight flex items-center gap-1.5">
              FLOW <span className="text-[10px] bg-[#6C5CE7]/20 text-[#8B7CFF] px-1.5 py-0.5 rounded font-mono">APP</span>
            </h1>
            <p className="text-[10px] text-slate-400">AI Voice Typing Assistant</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setDarkMode(!darkMode)}
            className={`p-2 rounded-xl transition-colors ${darkMode ? 'bg-[#17171F] text-yellow-400' : 'bg-slate-100 text-slate-600'}`}
            title="Toggle Theme"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            onClick={onOpenDictation}
            className="p-2.5 rounded-xl bg-gradient-to-r from-[#6C5CE7] to-[#8B7CFF] text-white shadow-lg shadow-[#6C5CE7]/30 flex items-center gap-1.5 font-semibold text-xs"
          >
            <Sparkles className="w-4 h-4" />
            <span>Dictate</span>
          </button>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav className={`fixed bottom-0 left-0 right-0 z-40 border-t flex items-center justify-around py-2.5 px-2 select-none shadow-2xl ${darkMode ? 'bg-[#12121A]/95 backdrop-blur-md border-[#20202A] text-white' : 'bg-white/95 backdrop-blur-md border-slate-200 text-slate-900'}`}>
        {bottomNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-1 py-1 px-3 rounded-2xl transition-all ${
                isActive ? 'text-[#8B7CFF] font-bold scale-105' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};

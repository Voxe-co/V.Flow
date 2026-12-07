import React from 'react';
import { ActiveTab } from '../types';
import {
  BookOpen,
  History,
  Home,
  Mic,
  Moon,
  Settings,
  Smartphone,
  Sun,
} from 'lucide-react';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  onOpenDictation: () => void;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenDictation,
  darkMode,
  setDarkMode,
}) => {
  const navItems: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Home', icon: Home },
    { id: 'sandbox', label: 'Apps', icon: Smartphone },
    { id: 'history', label: 'History', icon: History },
    { id: 'library', label: 'Library', icon: BookOpen },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <>
      {/* Compact Top App Bar (<= 56px, clean 3-zone structure) */}
      <header className="sticky top-0 z-30 h-14 px-4 md:px-6 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-[#20202A] bg-white/90 dark:bg-[#0B0B10]/90 backdrop-blur-md pt-safe">
        <button
          onClick={() => setActiveTab('dashboard')}
          className="flex items-center gap-2.5 text-slate-900 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6C5CE7] rounded-lg"
        >
          <span className="w-8 h-8 rounded-xl bg-[#6C5CE7] text-white flex items-center justify-center">
            <Mic className="w-4 h-4" />
          </span>
          <span className="font-extrabold text-base tracking-tight">FLOW</span>
        </button>

        {/* Desktop Inline Navigation */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`whitespace-nowrap shrink-0 transition-colors py-1 ${
                activeTab === item.id
                  ? 'text-[#6C5CE7] dark:text-[#8B7CFF] font-semibold'
                  : 'text-slate-500 dark:text-[#A3A3B2] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setDarkMode(!darkMode)}
            aria-label="Toggle color theme"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-[#A3A3B2] hover:bg-slate-100 dark:hover:bg-[#17171F] transition-colors"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            onClick={onOpenDictation}
            className="min-h-[40px] px-4 rounded-xl bg-[#6C5CE7] hover:bg-[#5E4EDB] text-white text-xs font-semibold whitespace-nowrap shrink-0 active:scale-[0.98] transition-all"
          >
            Dictate
          </button>
        </div>
      </header>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 items-center border-t border-slate-200 dark:border-[#20202A] bg-white/95 dark:bg-[#111118]/95 backdrop-blur-md pb-safe">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[54px] flex flex-col items-center justify-center gap-1 transition-colors ${
                isActive
                  ? 'text-[#6C5CE7] dark:text-[#8B7CFF] font-semibold'
                  : 'text-slate-500 dark:text-[#A3A3B2]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] tracking-tight whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};

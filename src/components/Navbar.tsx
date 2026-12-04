import React from 'react';
import { Sparkles, BookOpen } from 'lucide-react';

interface NavbarProps {
  currentView: string;
  onNavigateHome: () => void;
  onNewQuiz: () => void;
  hasActiveSession: boolean;
  onResumeQuiz: () => void;
  aiConfigured: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onNavigateHome,
  onNewQuiz,
  hasActiveSession,
  onResumeQuiz,
  aiConfigured,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          onClick={onNavigateHome}
          className="flex items-center gap-2 text-left group transition-opacity hover:opacity-90 cursor-pointer"
        >
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-sm">
            <BookOpen className="w-4 h-4" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            QuizCraft AI
          </span>
        </button>

        {/* Zone 2: Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            onClick={onNavigateHome}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentView === 'home' ? 'text-indigo-600 font-semibold' : 'hover:text-slate-900'
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={onNewQuiz}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentView === 'material' || currentView === 'config'
                ? 'text-indigo-600 font-semibold'
                : 'hover:text-slate-900'
            }`}
          >
            Create Quiz
          </button>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 whitespace-nowrap shrink-0">
            <span
              className={`inline-block w-2 h-2 rounded-full ${
                aiConfigured ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            <span>{aiConfigured ? 'Gemini 3.8 Flash' : 'Demo Mode Engine'}</span>
          </div>
        </nav>

        {/* Zone 3: Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          {hasActiveSession && currentView !== 'in_progress' && currentView !== 'feedback' && (
            <button
              onClick={onResumeQuiz}
              className="px-3.5 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Resume Quiz
            </button>
          )}
          <button
            onClick={onNewQuiz}
            className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Create New Quiz</span>
          </button>
        </div>
      </div>
    </header>
  );
};

import React from 'react';
import {
  Award,
  RotateCcw,
  BookOpen,
  CheckCircle2,
  XCircle,
  Layers,
  ArrowRight,
  TrendingUp,
  AlertTriangle,
  ChevronDown,
  RefreshCw,
} from 'lucide-react';
import { QuizResultsData } from '../types/quiz.js';

interface FinalResultsProps {
  results: QuizResultsData;
  onRetryMissed: () => void;
  onRestartQuiz: () => void;
  onReturnHome: () => void;
  isRetrying: boolean;
}

export const FinalResults: React.FC<FinalResultsProps> = ({
  results,
  onRetryMissed,
  onRestartQuiz,
  onReturnHome,
  isRetrying,
}) => {
  const hasMissedQuestions = results.missedQuestions.length > 0;

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in duration-200">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-lg text-xs font-semibold text-indigo-700">
          <Award className="w-3.5 h-3.5" />
          <span>
            {results.mode === 'enforce'
              ? results.isConceptMastered
                ? 'Concept Mastered!'
                : 'Enforce Drill Completed'
              : results.isRetry
              ? 'Targeted Retry Completed'
              : 'Assessment Completed'}
          </span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          {results.mode === 'enforce' ? 'Concept Mastery Report' : 'Quiz Assessment Results'}
        </h1>
        <p className="text-sm text-slate-500 font-medium">
          {results.quizTitle}
          {results.mode === 'enforce' && results.targetConcept && (
            <span className="block text-xs text-amber-800 font-semibold mt-1">
              Focal Concept Drilled: "{results.targetConcept}"
            </span>
          )}
        </p>
      </div>

      {/* Main KPI Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="text-center py-6 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Overall Accuracy
          </span>
          <div className="text-5xl font-extrabold text-indigo-600 font-mono tracking-tight">
            {results.finalPercentage}%
          </div>
          <p className="text-sm font-semibold text-slate-700">
            Final Score: {results.finalScore} / {results.answeredQuestions} Correct
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto pt-1 leading-relaxed">
            {results.performanceSummary}
          </p>
        </div>

        {/* 3-Col KPI Metrics */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4 text-center">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-[10px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider block">
              Total Questions
            </span>
            <span className="text-lg sm:text-xl font-bold text-slate-800 font-mono">
              {results.answeredQuestions}
            </span>
          </div>

          <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-100">
            <span className="text-[10px] sm:text-xs font-semibold text-emerald-700 uppercase tracking-wider block">
              Correct
            </span>
            <span className="text-lg sm:text-xl font-bold text-emerald-900 font-mono">
              {results.correctAnswers}
            </span>
          </div>

          <div className="p-3 bg-rose-50/70 rounded-xl border border-rose-100">
            <span className="text-[10px] sm:text-xs font-semibold text-rose-700 uppercase tracking-wider block">
              Incorrect
            </span>
            <span className="text-lg sm:text-xl font-bold text-rose-900 font-mono">
              {results.incorrectAnswers}
            </span>
          </div>
        </div>

        {/* Round-by-Round Breakdown */}
        {results.mode !== 'enforce' && results.rounds.length > 1 && (
          <div className="space-y-3 border-t border-slate-100 pt-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-600" />
              <span>Round-by-Round Breakdown</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {results.rounds.map((round) => (
                <div
                  key={round.roundNumber}
                  className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-between text-xs"
                >
                  <span className="font-semibold text-slate-700">Round {round.roundNumber}</span>
                  <div className="text-right">
                    <span className="font-mono font-bold text-slate-900">
                      {round.correctCount}/{round.totalCount}
                    </span>{' '}
                    <span className="text-slate-500 font-mono">({round.percentage}%)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Missed Questions Pedagogical Review */}
      {hasMissedQuestions ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                <span>Missed Questions Review ({results.missedQuestions.length})</span>
              </h2>
              <p className="text-xs text-slate-500">
                Study the authoritative explanations to master these concepts before retrying
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {results.missedQuestions.map((missed, idx) => {
              const selectedOpt = missed.options.find((o) => o.id === missed.selectedOptionId);
              const correctOpt = missed.options.find((o) => o.id === missed.correctOptionId);

              return (
                <div
                  key={missed.questionId}
                  className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded bg-rose-100 text-rose-700 text-xs font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="text-xs text-slate-400 font-semibold">
                        Round {missed.roundNumber}
                      </span>
                    </div>
                  </div>

                  <p className="text-sm font-semibold text-slate-900 leading-snug">
                    {missed.questionText}
                  </p>

                  <div className="space-y-2 pt-1 text-xs">
                    {/* User's incorrect choice */}
                    <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-lg flex items-start gap-2.5 text-rose-950">
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-rose-800 uppercase tracking-wider text-[10px] block">
                          Your Answer (Incorrect)
                        </span>
                        <p className="mt-0.5">{selectedOpt?.text || 'Unanswered'}</p>
                      </div>
                    </div>

                    {/* Authoritative correct answer */}
                    <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-lg flex items-start gap-2.5 text-emerald-950">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-emerald-800 uppercase tracking-wider text-[10px] block">
                          Correct Answer
                        </span>
                        <p className="mt-0.5 font-medium">{correctOpt?.text}</p>
                      </div>
                    </div>

                    {/* Explanation */}
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 leading-relaxed space-y-1">
                      <span className="font-bold text-slate-800 text-[11px] block uppercase tracking-wider">
                        Explanation:
                      </span>
                      <p>{missed.explanation}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-emerald-50/50 border border-emerald-200 rounded-2xl p-8 text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-emerald-950">Flawless 100% Mastery!</h3>
          <p className="text-xs text-emerald-800 max-w-sm mx-auto">
            You answered every single question correctly on the first attempt with zero missed items.
          </p>
        </div>
      )}

      {/* Action Footer */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={onReturnHome}
          className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
        >
          Return to Dashboard
        </button>

        <div className="flex flex-wrap items-center gap-3">
          {hasMissedQuestions && (
            <button
              onClick={onRetryMissed}
              disabled={isRetrying}
              className="px-4 py-2.5 text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 disabled:opacity-50 rounded-xl transition-colors flex items-center gap-2 cursor-pointer shadow-xs"
            >
              {isRetrying ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Preparing Retry Attempt...</span>
                </>
              ) : (
                <>
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retry {results.missedQuestions.length} Missed Questions</span>
                </>
              )}
            </button>
          )}

          <button
            onClick={onRestartQuiz}
            className="px-5 py-2.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-all shadow-sm flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart Full Quiz</span>
          </button>
        </div>
      </div>
    </div>
  );
};

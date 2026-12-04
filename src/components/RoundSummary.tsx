import React from 'react';
import { Award, ArrowRight, CheckCircle2, XCircle, Layers, TrendingUp } from 'lucide-react';
import { RoundSummaryData } from '../types/quiz.js';

interface RoundSummaryProps {
  quizTitle: string;
  summary: RoundSummaryData;
  onContinueNextRound: () => void;
  onViewFinalResults: () => void;
}

export const RoundSummary: React.FC<RoundSummaryProps> = ({
  quizTitle,
  summary,
  onContinueNextRound,
  onViewFinalResults,
}) => {
  const incorrectInRound = summary.roundQuestions - summary.roundScore;

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in duration-200">
      {/* Round Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-lg text-xs font-semibold text-indigo-700">
          <Layers className="w-3.5 h-3.5" />
          <span>Round {summary.roundNumber} Completed</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Round {summary.roundNumber} Performance
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">{quizTitle}</p>
      </div>

      {/* Main Score Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        {/* Round Accuracy Big KPI */}
        <div className="text-center py-4 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Round Accuracy
          </span>
          <div className="text-4xl font-extrabold text-indigo-600 font-mono">
            {summary.roundAccuracy}%
          </div>
          <p className="text-xs text-slate-600 font-medium">
            {summary.roundScore} of {summary.roundQuestions} correct this round
          </p>
        </div>

        {/* Round Breakdown Cards */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-emerald-50/60 border border-emerald-100 rounded-xl flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider block">
                Correct
              </span>
              <span className="text-lg font-bold text-emerald-950 font-mono">
                {summary.roundScore}
              </span>
            </div>
          </div>

          <div className="p-4 bg-rose-50/60 border border-rose-100 rounded-xl flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center font-bold text-sm shrink-0">
              <XCircle className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-rose-800 uppercase tracking-wider block">
                Incorrect
              </span>
              <span className="text-lg font-bold text-rose-950 font-mono">
                {incorrectInRound}
              </span>
            </div>
          </div>
        </div>

        {/* Cumulative Score Summary (Never resets) */}
        <div className="border-t border-slate-100 pt-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span className="font-semibold text-slate-700 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-indigo-600" />
              <span>Cumulative Assessment Standing:</span>
            </span>
            <span className="font-mono font-bold text-slate-900">
              {summary.cumulativeScore} / {summary.cumulativeAnswered} correct (
              {summary.cumulativeAccuracy}%)
            </span>
          </div>

          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className="bg-indigo-600 h-2 rounded-full transition-all"
              style={{ width: `${Math.max(5, summary.cumulativeAccuracy)}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-400">
            Rounds completed: {summary.roundNumber} of {summary.totalRounds}
          </p>
        </div>
      </div>

      {/* Navigation Button */}
      <div className="flex justify-end">
        {!summary.isFinalRound ? (
          <button
            onClick={onContinueNextRound}
            className="w-full sm:w-auto px-7 py-3 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all shadow-sm hover:shadow flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Continue to Round {summary.roundNumber + 1}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={onViewFinalResults}
            className="w-full sm:w-auto px-7 py-3 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>View Final Assessment Results</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};

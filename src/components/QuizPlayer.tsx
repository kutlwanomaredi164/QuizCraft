import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Award,
  Layers,
  HelpCircle,
  Target,
  RefreshCw,
  BookOpen,
  Cpu,
} from 'lucide-react';
import { PlayerQuestion, AnswerSubmissionResult } from '../types/quiz.js';
import { cleanConceptList } from '../utils/conceptUtils.js';

interface QuizPlayerProps {
  quizTitle: string;
  question: PlayerQuestion;
  onSubmitAnswer: (optionId: string) => Promise<void>;
  onAdvance: () => void;
  feedback: AnswerSubmissionResult | null;
  selectedOptionId: string | null;
  onSelectOption: (optionId: string) => void;
  isSubmitting: boolean;
  cumulativeScore: number;
  roundScore: number;
  totalAnswered: number;
  onMasterConcept?: () => void;
  onSwitchConcept?: (newConcept: string) => Promise<void>;
  isSwitchingConcept?: boolean;
  availableConcepts?: string[];
  masteredConcepts?: string[];
  studyMaterialText?: string;
  onReturnToConfig?: () => void;
}

export const QuizPlayer: React.FC<QuizPlayerProps> = ({
  quizTitle,
  question,
  onSubmitAnswer,
  onAdvance,
  feedback,
  selectedOptionId,
  onSelectOption,
  isSubmitting,
  cumulativeScore,
  roundScore,
  totalAnswered,
  onMasterConcept,
  onSwitchConcept,
  isSwitchingConcept = false,
  availableConcepts = [],
  masteredConcepts = [],
  studyMaterialText,
  onReturnToConfig,
}) => {
  const [customConceptInput, setCustomConceptInput] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);
  const isAnswered = !!feedback;
  const progressPercent = Math.round(
    ((question.questionNumber - 1) / question.totalQuestions) * 100
  );

  // Combine and clean concepts so only primary, full main concepts are displayed
  const allAvailableConcepts = cleanConceptList(
    [
      ...(question.availableConcepts || []),
      ...availableConcepts,
      ...(question.targetConcept ? [question.targetConcept] : []),
    ],
    studyMaterialText
  );

  const currentMastered = cleanConceptList(
    [
      ...(question.masteredConcepts || []),
      ...masteredConcepts,
    ],
    studyMaterialText
  );

  // Keyboard navigation: A-D or 1-4 to select option, Enter to submit or continue
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in an input
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (!isAnswered) {
        const key = e.key.toUpperCase();
        if (key === 'A' || key === '1') {
          if (question.options[0]) onSelectOption(question.options[0].id);
        } else if (key === 'B' || key === '2') {
          if (question.options[1]) onSelectOption(question.options[1].id);
        } else if (key === 'C' || key === '3') {
          if (question.options[2]) onSelectOption(question.options[2].id);
        } else if (key === 'D' || key === '4') {
          if (question.options[3]) onSelectOption(question.options[3].id);
        } else if (e.key === 'Enter' && selectedOptionId && !isSubmitting) {
          onSubmitAnswer(selectedOptionId);
        }
      } else {
        if (e.key === 'Enter') {
          onAdvance();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAnswered, selectedOptionId, isSubmitting, question.options, onSelectOption, onSubmitAnswer, onAdvance]);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Top Navigation Row: Return to Quiz Configuration */}
      <div className="flex items-center justify-between">
        {onReturnToConfig && (
          <button
            type="button"
            onClick={onReturnToConfig}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:text-indigo-600 bg-white hover:bg-slate-50 border border-slate-300 hover:border-indigo-300 rounded-xl transition-all cursor-pointer shadow-2xs group"
            title="Return to Quiz Configuration"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-slate-500 group-hover:text-indigo-600 transition-colors" />
            <span>Return</span>
          </button>
        )}
        <div className="flex items-center gap-2.5 ml-auto">
          {question.distractorMode === 'ai' ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
              <Cpu className="w-3 h-3 text-indigo-600" />
              <span>AI Distractors</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <BookOpen className="w-3 h-3 text-emerald-600" />
              <span>Source Distractors</span>
            </span>
          )}

          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
            {question.mode === 'enforce' ? (
              <>
                <span className="text-amber-800 font-semibold flex items-center gap-1">
                  <Target className="w-3.5 h-3.5 text-amber-600" />
                  <span>Endless Drill</span>
                </span>
                <span className="text-slate-300">·</span>
                <span className="font-bold text-slate-700">Question #{question.questionNumber} (∞)</span>
              </>
            ) : (
              <>
                <span>Question {question.questionNumber} of {question.totalQuestions}</span>
                <span className="text-slate-300">·</span>
                <span>Round {question.roundNumber}</span>
              </>
            )}
          </div>
        </div>
      </div>
      {/* Target Focal Concept / Questions to enforce Div */}
      {question.mode === 'enforce' && (
        <div className="bg-gradient-to-r from-amber-50 via-amber-100/40 to-orange-50 border-2 border-amber-300 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-200/80 pb-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs shrink-0">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-amber-950 uppercase tracking-wider flex items-center gap-2">
                  <span>Target Focal Concept / Questions to enforce</span>
                </h2>
                <p className="text-xs text-amber-900 leading-snug">
                  Asking endless, repeatless questions on this concept. Click <strong>"I now get it"</strong> whenever you are ready!
                </p>
              </div>
            </div>

            {/* Currently Active Badge */}
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider">
                Active Focal Concept:
              </span>
              <span className="px-3 py-1 bg-amber-500 text-white text-xs font-extrabold rounded-lg shadow-xs flex items-center gap-1.5 animate-pulse">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{question.targetConcept || 'Active Concept'}</span>
              </span>
            </div>
          </div>

          {/* Concept Switcher Buttons */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-950 uppercase tracking-wider block">
                Switch Focal Concept:
              </span>
              {isSwitchingConcept && (
                <span className="text-xs text-amber-900 font-bold flex items-center gap-1.5 animate-pulse">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-700" />
                  <span>AI generating questions for selected concept...</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {allAvailableConcepts.map((concept, idx) => {
                const isActive =
                  question.targetConcept?.toLowerCase().trim() === concept.toLowerCase().trim();
                const isMastered = currentMastered.some(
                  (m) => m.toLowerCase().trim() === concept.toLowerCase().trim()
                );

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isSwitchingConcept}
                    onClick={() => {
                      if (!isActive && onSwitchConcept) {
                        onSwitchConcept(concept);
                      }
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed ${
                      isActive
                        ? 'bg-amber-600 text-white shadow-xs ring-2 ring-amber-400'
                        : isMastered
                        ? 'bg-emerald-100 text-emerald-950 border border-emerald-300 hover:bg-emerald-200'
                        : 'bg-white text-slate-800 border border-amber-300 hover:bg-amber-100 hover:border-amber-400 shadow-2xs'
                    }`}
                  >
                    {isMastered && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />}
                    <span>{concept}</span>
                    {isActive ? (
                      <span className="text-[10px] bg-amber-700/90 text-amber-100 px-1.5 py-0.5 rounded font-mono">
                        Active Focus
                      </span>
                    ) : (
                      <span className="text-[10px] text-amber-800/60 font-normal">Switch</span>
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setShowCustomInput(!showCustomInput)}
                className="px-3 py-2 text-xs font-bold text-amber-900 bg-amber-200/80 hover:bg-amber-300/80 border border-amber-300 rounded-xl transition-colors cursor-pointer"
              >
                {showCustomInput ? 'Cancel' : '+ Custom Concept'}
              </button>
            </div>

            {/* Custom concept text input */}
            {showCustomInput && (
              <div className="pt-2 flex items-center gap-2 max-w-md animate-in fade-in duration-150">
                <input
                  type="text"
                  placeholder="Type any specific concept or question to enforce..."
                  value={customConceptInput}
                  onChange={(e) => setCustomConceptInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && customConceptInput.trim() && onSwitchConcept) {
                      onSwitchConcept(customConceptInput.trim());
                      setCustomConceptInput('');
                      setShowCustomInput(false);
                    }
                  }}
                  className="text-xs px-3 py-2 bg-white border border-amber-300 rounded-xl text-slate-900 placeholder:text-slate-400 flex-1 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
                <button
                  type="button"
                  disabled={!customConceptInput.trim() || isSwitchingConcept}
                  onClick={() => {
                    if (customConceptInput.trim() && onSwitchConcept) {
                      onSwitchConcept(customConceptInput.trim());
                      setCustomConceptInput('');
                      setShowCustomInput(false);
                    }
                  }}
                  className="text-xs px-4 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white font-bold rounded-xl transition-colors cursor-pointer shrink-0"
                >
                  Drill Concept
                </button>
              </div>
            )}
          </div>

          {/* In-Drill Mastery Declaration Bar */}
          <div className="pt-3 border-t border-amber-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-amber-900">
            <span className="leading-snug">
              Mastered this concept? Click <strong>"I now get it"</strong> to conclude the drill with mastery, or keep practicing endless questions!
            </span>
            {onMasterConcept && (
              <button
                type="button"
                onClick={onMasterConcept}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                title="Conclude drill and declare concept mastery"
              >
                <CheckCircle2 className="w-4 h-4 text-white" />
                <span>I now get it</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Quiz Header & Metrics Strip */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                {question.mode === 'enforce' ? 'Enforce Mode Drill' : 'Active Assessment'}
              </span>
              {question.mode === 'enforce' && (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
                  ∞ Endless Concept Mastery Drill
                </span>
              )}
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 truncate">{quizTitle}</h1>
            {question.mode === 'enforce' && question.targetConcept && (
              <p className="text-xs text-amber-800 font-medium">
                Drilling Concept: <strong className="font-bold text-amber-950">"{question.targetConcept}"</strong>
              </p>
            )}
            {question.aiInstructions && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-indigo-50 border border-indigo-200 text-indigo-900 rounded-lg text-xs font-semibold mt-1 max-w-full">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span className="truncate">Directive: "{question.aiInstructions}"</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                {question.mode === 'enforce' ? 'Items Correct' : 'Round Score'}
              </span>
              <span className="text-sm font-bold text-slate-800 font-mono">
                {question.mode === 'enforce' ? cumulativeScore : roundScore} pts
              </span>
            </div>
            <div className="h-7 w-px bg-slate-200" />
            <div className="text-right">
              <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                Total Score
              </span>
              <span className="text-sm font-bold text-indigo-600 font-mono">
                {cumulativeScore} / {totalAnswered}
              </span>
            </div>
          </div>
        </div>

        {/* Progress Bar & Indicators */}
        {question.mode === 'enforce' ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-amber-950 font-medium">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-amber-100 text-amber-900 font-bold rounded flex items-center gap-1">
                  <Target className="w-3 h-3 text-amber-700" />
                  <span>Question #{question.questionNumber}</span>
                </span>
                <span className="text-amber-800 font-semibold">Endless Stream (No Cap)</span>
              </div>
              <span className="font-mono text-slate-500">
                {totalAnswered} Questions Attempted
              </span>
            </div>
            <div className="w-full bg-amber-100 rounded-full h-2 overflow-hidden">
              <div
                className="bg-gradient-to-r from-amber-500 to-emerald-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(8, totalAnswered * 12))}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-600 font-medium">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 font-bold rounded">
                  Round {question.roundNumber}
                </span>
                <span>
                  Item {question.questionIndexInRound} of {question.totalInRound} in round
                </span>
              </div>
              <span className="font-mono text-slate-500">
                Question {question.questionNumber} of {question.totalQuestions}
              </span>
            </div>

            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
              <div
                className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${Math.max(5, progressPercent)}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Primary Question Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="space-y-2">
          <span className="text-xs font-bold text-indigo-600 tracking-wider uppercase">
            Question #{question.questionNumber}
          </span>
          <h2 className="text-lg sm:text-xl font-semibold text-slate-900 leading-relaxed">
            {question.questionText}
          </h2>
        </div>

        {/* Four Answer Options */}
        <div className="grid grid-cols-1 gap-3">
          {question.options.map((option, idx) => {
            const letter = String.fromCharCode(65 + idx);
            const isSelected = selectedOptionId === option.id;

            // Feedback highlights after submission
            let cardStyle =
              'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 hover:border-slate-300';
            let badgeStyle = 'bg-white text-slate-700 border-slate-200';
            let statusIcon = null;

            if (isAnswered) {
              const isCorrectOption = feedback.correctOptionId === option.id;
              const isThisSelected = feedback.selectedOptionId === option.id;

              if (isCorrectOption) {
                cardStyle = 'border-emerald-500 bg-emerald-50/80 text-emerald-950 font-semibold ring-1 ring-emerald-500';
                badgeStyle = 'bg-emerald-600 text-white border-emerald-600';
                statusIcon = <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 ml-auto" />;
              } else if (isThisSelected && !feedback.isCorrect) {
                cardStyle = 'border-rose-400 bg-rose-50/80 text-rose-950 ring-1 ring-rose-400';
                badgeStyle = 'bg-rose-600 text-white border-rose-600';
                statusIcon = <XCircle className="w-5 h-5 text-rose-600 shrink-0 ml-auto" />;
              } else {
                cardStyle = 'border-slate-100 bg-slate-50/50 text-slate-400 opacity-60';
                badgeStyle = 'bg-slate-100 text-slate-400 border-slate-200';
              }
            } else if (isSelected) {
              cardStyle =
                'border-indigo-600 bg-indigo-50/70 text-indigo-950 font-semibold ring-2 ring-indigo-500/20';
              badgeStyle = 'bg-indigo-600 text-white border-indigo-600';
            }

            return (
              <button
                key={option.id}
                type="button"
                disabled={isAnswered || isSubmitting}
                onClick={() => onSelectOption(option.id)}
                className={`w-full p-4 rounded-xl border text-left transition-all flex items-center gap-4 cursor-pointer disabled:cursor-default ${cardStyle}`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 border transition-colors ${badgeStyle}`}
                >
                  {letter}
                </div>
                <span className="text-sm sm:text-base flex-1 leading-snug">{option.text}</span>
                {statusIcon}
              </button>
            );
          })}
        </div>

        {/* Immediate Feedback Card (Visible only after submission) */}
        {isAnswered && (
          <div
            className={`p-5 rounded-xl border space-y-3 animate-in fade-in duration-200 ${
              feedback.isCorrect
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                : 'bg-rose-50/70 border-rose-200 text-rose-950'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.isCorrect ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span className="font-bold text-sm text-emerald-800">Correct Answer (+1 Point)</span>
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5 text-rose-600" />
                  <span className="font-bold text-sm text-rose-800">Incorrect Answer (0 Points)</span>
                </>
              )}
            </div>

            <div className="space-y-1 text-xs leading-relaxed">
              <span className="font-bold uppercase tracking-wider text-[11px] opacity-75">
                Authoritative Explanation:
              </span>
              <p className="font-medium text-slate-800">{feedback.explanation}</p>
            </div>

            {/* Distractor clarification if user picked incorrect */}
            {!feedback.isCorrect &&
              feedback.incorrectOptionExplanations &&
              feedback.incorrectOptionExplanations[feedback.selectedOptionId] && (
                <div className="text-xs pt-1 border-t border-rose-200/60 text-rose-900">
                  <span className="font-semibold">Why your choice was incorrect: </span>
                  {feedback.incorrectOptionExplanations[feedback.selectedOptionId]}
                </div>
              )}
          </div>
        )}

        {/* Submit or Continue Action Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
          <div className="text-[11px] text-slate-400 order-2 sm:order-1">
            {!isAnswered
              ? 'Press 1-4 or A-D to select, Enter to submit'
              : 'Press Enter to continue'}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-end order-1 sm:order-2">
            {question.mode === 'enforce' && onMasterConcept && (
              <button
                type="button"
                onClick={onMasterConcept}
                className="px-4 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 border border-emerald-700 rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                title="Conclude drill and declare concept mastery"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                <span>I now get it</span>
              </button>
            )}

            {!isAnswered ? (
              <button
                onClick={() => selectedOptionId && onSubmitAnswer(selectedOptionId)}
                disabled={!selectedOptionId || isSubmitting}
                className="px-6 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl transition-all shadow-sm flex items-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Validating...</span>
                  </>
                ) : (
                  <span>Submit Answer</span>
                )}
              </button>
            ) : (
              <button
                onClick={onAdvance}
                className="px-6 py-2.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-all shadow-sm flex items-center gap-2 cursor-pointer"
              >
                <span>
                  {feedback.isQuizOver
                    ? 'View Final Results'
                    : feedback.isRoundOver
                    ? 'View Round Summary'
                    : question.mode === 'enforce'
                    ? 'Next Drill Question'
                    : 'Next Question'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Trash2,
  Edit3,
  Plus,
  Play,
  RotateCcw,
  Sparkles,
  Info,
  Check,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Quiz, Question, QuestionOption } from '../types/quiz.js';

interface QuestionReviewProps {
  quiz: Quiz;
  warnings?: string[];
  isDemoMode?: boolean;
  onStartQuiz: (updatedQuiz: Quiz) => void;
  onBackToConfig: () => void;
}

export const QuestionReview: React.FC<QuestionReviewProps> = ({
  quiz,
  warnings,
  isDemoMode,
  onStartQuiz,
  onBackToConfig,
}) => {
  const [questions, setQuestions] = useState<Question[]>(quiz.questions);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);

  // Recalculate round metrics dynamically if questions are removed or added
  const totalQuestions = questions.length;
  const perRound = Math.max(1, quiz.questionsPerRound);
  const roundCount = Math.ceil(totalQuestions / perRound);

  // Validation check: at least 1 question, and all questions have 4 options and 1 valid correct option
  const validationErrors: string[] = [];
  if (totalQuestions === 0) {
    validationErrors.push('The quiz must contain at least 1 question.');
  }

  questions.forEach((q, idx) => {
    if (!q.questionText.trim()) {
      validationErrors.push(`Question #${idx + 1} has empty question text.`);
    }
    if (q.options.length !== 4) {
      validationErrors.push(`Question #${idx + 1} must have exactly 4 answer options.`);
    }
    const hasCorrect = q.options.some((o) => o.id === q.correctOptionId);
    if (!hasCorrect) {
      validationErrors.push(`Question #${idx + 1} has no valid correct answer selected.`);
    }
    const optionTexts = q.options.map((o) => o.text.trim().toLowerCase());
    const uniqueTexts = new Set(optionTexts);
    if (uniqueTexts.size < 4) {
      validationErrors.push(`Question #${idx + 1} contains duplicate answer options.`);
    }
  });

  const isValid = validationErrors.length === 0;

  const handleUpdateQuestion = (updatedQ: Question) => {
    setQuestions((prev) => prev.map((q) => (q.id === updatedQ.id ? updatedQ : q)));
  };

  const handleRemoveQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const handleAddQuestion = () => {
    const newId = `q_custom_${Date.now()}`;
    const newQ: Question = {
      id: newId,
      quizId: quiz.id,
      questionText: 'New Question Title',
      options: [
        { id: 'opt_a', text: 'Option A (Correct Answer)' },
        { id: 'opt_b', text: 'Option B' },
        { id: 'opt_c', text: 'Option C' },
        { id: 'opt_d', text: 'Option D' },
      ],
      correctOptionId: 'opt_a',
      explanation: 'Authoritative explanation of the correct option.',
      validationStatus: 'valid',
      difficulty: 'medium',
    };
    setQuestions((prev) => [...prev, newQ]);
    setEditingQuestionId(newId);
  };

  const handleFinalStart = () => {
    if (!isValid) return;

    const updatedQuiz: Quiz = {
      ...quiz,
      questions,
      totalQuestions: questions.length,
      roundCount: Math.ceil(questions.length / Math.max(1, quiz.questionsPerRound)),
    };

    onStartQuiz(updatedQuiz);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button
            onClick={onBackToConfig}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors mb-2 cursor-pointer"
          >
            &larr; Back to Configuration
          </button>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {quiz.mode === 'enforce' ? 'Step 3: Review Initial Drill Questions' : 'Step 3: Review & Edit Questions'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {quiz.mode === 'enforce'
              ? `Review the starting questions for concept "${quiz.targetConcept || 'focal concept'}". Once started, the drill runs endlessly with repeatless questions until you click "I now get it"!`
              : 'Verify every question, customize wording, adjust answer keys, or add supplemental items'}
          </p>
        </div>

        {/* Quick summary stats */}
        <div className="flex items-center gap-2 p-2 bg-slate-100 rounded-xl text-xs font-medium text-slate-700 self-start sm:self-center">
          {quiz.mode === 'enforce' ? (
            <>
              <span className="font-bold text-amber-900">{totalQuestions} Initial Questions</span>
              <span>·</span>
              <span className="font-semibold text-amber-800">Endless Drill (∞)</span>
              <span>·</span>
              <span className={isValid ? 'text-emerald-700 font-semibold' : 'text-rose-600 font-semibold'}>
                {isValid ? 'Verified Key' : 'Action Required'}
              </span>
            </>
          ) : (
            <>
              <span className="font-bold text-slate-900">{totalQuestions} Questions</span>
              <span>·</span>
              <span>{roundCount} Rounds ({perRound}/round)</span>
              <span>·</span>
              <span className={isValid ? 'text-emerald-700 font-semibold' : 'text-rose-600 font-semibold'}>
                {isValid ? 'Verified Key' : 'Action Required'}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Warnings & Notices */}
      {isDemoMode && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3 text-xs text-amber-900">
          <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-950">Curated Local Generation Engine</p>
            <p className="text-amber-800 leading-normal mt-0.5">
              These questions were extracted algorithmically from your learning material using our
              high-fidelity parsing rules. Feel free to review and customize each question below.
            </p>
          </div>
        </div>
      )}

      {warnings && warnings.length > 0 && (
        <div className="p-4 bg-slate-100 border border-slate-200 rounded-xl space-y-1 text-xs text-slate-700">
          {warnings.map((w, idx) => (
            <p key={idx} className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
              <span>{w}</span>
            </p>
          ))}
        </div>
      )}

      {/* Validation Error Banner */}
      {!isValid && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl space-y-1.5 text-xs text-rose-800">
          <div className="flex items-center gap-2 font-bold text-rose-900">
            <AlertCircle className="w-4 h-4 text-rose-600" />
            <span>Questions Require Resolution Before Starting Quiz</span>
          </div>
          <ul className="list-disc list-inside space-y-0.5 text-rose-700 pl-1">
            {validationErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Questions List */}
      <div className="space-y-4">
        {questions.map((q, index) => {
          const isEditing = editingQuestionId === q.id;

          return (
            <div
              key={q.id}
              className={`bg-white border rounded-xl p-5 shadow-xs transition-all ${
                isEditing ? 'border-indigo-400 ring-2 ring-indigo-500/10' : 'border-slate-200'
              }`}
            >
              {/* Question Header */}
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
                    {index + 1}
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Question {index + 1} of {totalQuestions}
                  </span>
                  {q.difficulty && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium capitalize">
                      {q.difficulty}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setEditingQuestionId(isEditing ? null : q.id)}
                    className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                    title={isEditing ? 'Close editor' : 'Edit question'}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleRemoveQuestion(q.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                    title="Remove question"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Editable or Static View */}
              {isEditing ? (
                <div className="space-y-4 pt-2">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Question Text</label>
                    <textarea
                      rows={2}
                      value={q.questionText}
                      onChange={(e) =>
                        handleUpdateQuestion({ ...q, questionText: e.target.value })
                      }
                      className="w-full p-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-900"
                    />
                  </div>

                  {/* Options Editor */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700">
                      Answer Choices (Select radio button for Correct Answer)
                    </label>
                    <div className="space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const isCorrect = opt.id === q.correctOptionId;
                        return (
                          <div
                            key={opt.id}
                            className={`flex items-center gap-3 p-2.5 rounded-lg border transition-colors ${
                              isCorrect
                                ? 'bg-emerald-50/50 border-emerald-300'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`correct_${q.id}`}
                              checked={isCorrect}
                              onChange={() =>
                                handleUpdateQuestion({ ...q, correctOptionId: opt.id })
                              }
                              className="w-4 h-4 accent-emerald-600 cursor-pointer"
                              title="Mark as correct answer"
                            />
                            <span className="text-xs font-bold text-slate-500 w-4">
                              {String.fromCharCode(65 + optIdx)}
                            </span>
                            <input
                              type="text"
                              value={opt.text}
                              onChange={(e) => {
                                const newOpts = q.options.map((o) =>
                                  o.id === opt.id ? { ...o, text: e.target.value } : o
                                );
                                handleUpdateQuestion({ ...q, options: newOpts });
                              }}
                              className="flex-1 px-2.5 py-1 text-xs bg-white border border-slate-200 rounded focus:outline-none text-slate-900"
                            />
                            {isCorrect && (
                              <span className="text-[11px] font-semibold text-emerald-700 shrink-0">
                                Correct Answer
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Explanation Editor */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">
                      Authoritative Explanation
                    </label>
                    <textarea
                      rows={2}
                      value={q.explanation}
                      onChange={(e) => handleUpdateQuestion({ ...q, explanation: e.target.value })}
                      className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-800"
                    />
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      onClick={() => setEditingQuestionId(null)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
                    >
                      Save Question
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-slate-900 leading-snug">
                    {q.questionText}
                  </p>

                  {/* Options List */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {q.options.map((opt, optIdx) => {
                      const isCorrect = opt.id === q.correctOptionId;
                      return (
                        <div
                          key={opt.id}
                          className={`p-2.5 rounded-lg border text-xs flex items-center gap-2 ${
                            isCorrect
                              ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded flex items-center justify-center font-bold text-[11px] shrink-0 ${
                              isCorrect
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <span className="truncate">{opt.text}</span>
                          {isCorrect && (
                            <Check className="w-3.5 h-3.5 text-emerald-600 ml-auto shrink-0" />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Explanation Preview */}
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 space-y-1">
                    <span className="font-bold text-slate-700">Explanation:</span>
                    <p className="leading-relaxed">{q.explanation}</p>
                    {q.sourceItemId && (
                      <p className="text-[11px] text-slate-400 italic">
                        Source Reference: "{q.sourceItemId.slice(0, 100)}..."
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add New Question Button */}
      <button
        onClick={handleAddQuestion}
        className="w-full py-3 border border-dashed border-slate-300 hover:border-indigo-400 rounded-xl text-xs font-semibold text-slate-600 hover:text-indigo-600 transition-colors flex items-center justify-center gap-1.5 cursor-pointer bg-white"
      >
        <Plus className="w-4 h-4" />
        <span>Add Another Question Manually</span>
      </button>

      {/* Bottom Sticky Action Bar */}
      <div className="sticky bottom-4 bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl p-4 shadow-lg flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-slate-900">
            {quiz.mode === 'enforce'
              ? `Endless Drill on "${quiz.targetConcept || 'Target Concept'}"`
              : `${totalQuestions} Validated ${totalQuestions === 1 ? 'Question' : 'Questions'} Ready`}
          </p>
          <p className="text-[11px] text-slate-500">
            {quiz.mode === 'enforce'
              ? 'Repeatless questions will stream continuously until you press "I now get it"'
              : `${roundCount} Adaptive ${roundCount === 1 ? 'Round' : 'Rounds'} (${perRound} per round)`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onBackToConfig}
            className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            Change Settings
          </button>
          <button
            onClick={handleFinalStart}
            disabled={!isValid}
            className={`px-6 py-2.5 text-xs font-bold text-white disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all shadow-sm flex items-center gap-2 cursor-pointer ${
              quiz.mode === 'enforce'
                ? 'bg-amber-600 hover:bg-amber-700'
                : 'bg-indigo-600 hover:bg-indigo-700'
            }`}
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            <span>{quiz.mode === 'enforce' ? 'Launch Endless Drill' : 'Start Interactive Quiz'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

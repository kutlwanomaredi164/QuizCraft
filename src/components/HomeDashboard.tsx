import React from 'react';
import {
  Sparkles,
  BookOpen,
  Play,
  RotateCcw,
  CheckCircle2,
  Trash2,
  FileText,
  Clock,
  Layers,
  Award,
  ArrowRight,
  Info,
} from 'lucide-react';
import { Quiz, QuizResultsData } from '../types/quiz.js';
import { ActiveSession } from '../services/storage.js';
import { SAMPLE_STUDY_MATERIALS, SampleTopic } from '../data/sampleMaterial.js';

interface HomeDashboardProps {
  onStartNewQuiz: () => void;
  onStartEnforceMode: () => void;
  onSelectSampleTopic: (sample: SampleTopic) => void;
  activeSession: ActiveSession | null;
  onResumeSession: () => void;
  onDiscardSession: () => void;
  savedQuizzes: Quiz[];
  onTakeSavedQuiz: (quiz: Quiz) => void;
  onDeleteSavedQuiz: (quizId: string) => void;
  quizResults: QuizResultsData[];
  onReviewResult: (result: QuizResultsData) => void;
  onDeleteResult: (attemptId: string) => void;
  aiConfigured: boolean;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  onStartNewQuiz,
  onStartEnforceMode,
  onSelectSampleTopic,
  activeSession,
  onResumeSession,
  onDiscardSession,
  savedQuizzes,
  onTakeSavedQuiz,
  onDeleteSavedQuiz,
  quizResults,
  onReviewResult,
  onDeleteResult,
  aiConfigured,
}) => {
  return (
    <div className="space-y-10">
      {/* Hero Section */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 shadow-sm relative overflow-hidden">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-lg text-xs font-medium text-indigo-700 mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI-Powered Interactive Tutor</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
            Transform Study Material into Rigorous Quizzes
          </h1>

          <p className="text-base text-slate-600 mb-6 leading-relaxed">
            Paste lecture notes, study guides, or upload PDFs and documents. QuizCraft AI synthesizes
            verified multiple-choice questions, structures adaptive rounds, and gives immediate
            pedagogical feedback.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={onStartNewQuiz}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all shadow-sm hover:shadow flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Create New Quiz</span>
            </button>

            <button
              onClick={onStartEnforceMode}
              className="px-5 py-2.5 text-sm font-semibold text-amber-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-all shadow-sm hover:shadow flex items-center gap-2 cursor-pointer"
            >
              <Layers className="w-4 h-4 text-amber-900" />
              <span>Enforce Mode</span>
            </button>

            {activeSession && (
              <button
                onClick={onResumeSession}
                className="px-5 py-2.5 text-sm font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-indigo-700" />
                <span>Resume Active Quiz</span>
              </button>
            )}
          </div>
        </div>

        {/* Enforce Mode Spotlight Strip */}
        <div className="mt-8 p-5 bg-gradient-to-r from-amber-50 via-amber-100/40 to-orange-50 border border-amber-300 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500 text-white tracking-wider uppercase">
                New Mode
              </span>
              <span className="text-xs font-bold text-amber-950 uppercase tracking-wider">
                Enforce Mode — Concept Mastery Drill
              </span>
            </div>
            <p className="text-xs sm:text-sm text-amber-900 leading-relaxed max-w-xl">
              Force the AI to focus on <strong>1 concept, term, or question</strong> with endless repeatless questions. The AI continuously generates fresh questions testing every angle until you click <strong>"I now get it"</strong>!
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={onStartEnforceMode}
              className="px-4 py-2.5 text-xs font-bold text-amber-950 bg-amber-400 hover:bg-amber-300 border border-amber-500 rounded-xl transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
            >
              <Layers className="w-3.5 h-3.5 text-amber-900" />
              <span>Launch Enforce Drill</span>
            </button>
            <button
              onClick={() => {
                const archSample = SAMPLE_STUDY_MATERIALS.find((s) => s.id === 'cloud-architecture-resilience');
                if (archSample) {
                  onSelectSampleTopic(archSample);
                }
              }}
              className="px-3.5 py-2.5 text-xs font-bold text-amber-950 bg-amber-200 hover:bg-amber-300 border border-amber-400 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
              title="Test with Cloud Architecture (Design for Failure, Loose Coupling, Scalability, Elasticity, Automation)"
            >
              <span>Test Cloud Architecture</span>
              <ArrowRight className="w-3 h-3 text-amber-800" />
            </button>
            <button
              onClick={() => {
                const cloudSample = SAMPLE_STUDY_MATERIALS.find((s) => s.id === 'cloud-concepts');
                if (cloudSample) {
                  onSelectSampleTopic(cloudSample);
                }
              }}
              className="px-3.5 py-2.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-amber-300 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
              title="Test with pre-loaded Cloud Concepts (Automation, IaC, Horizontal/Vertical Scaling)"
            >
              <span>Test Cloud Concepts</span>
              <ArrowRight className="w-3 h-3 text-amber-700" />
            </button>
          </div>
        </div>

        {/* AI Engine Status Notice */}
        {!aiConfigured && (
          <div className="mt-8 p-3.5 bg-amber-50/80 border border-amber-200/80 rounded-xl flex items-start gap-3 text-xs text-amber-900">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-amber-950">Operating in Algorithmic Demo Mode</p>
              <p className="text-amber-800 leading-normal">
                No external Gemini API key is currently attached. The application will generate full-fidelity
                quizzes using our deterministic local curriculum parser. To enable live multimodal Gemini 3.8
                Flash generation, configure the <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">GEMINI_API_KEY</code> environment secret.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Active Unfinished Quiz Recovery Banner */}
      {activeSession && (
        <div className="bg-gradient-to-r from-indigo-50 to-white border border-indigo-200 rounded-xl p-5 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700">
                <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse" />
                <span>Unfinished Session Detected</span>
              </div>
              <h3 className="text-base font-bold text-slate-900">{activeSession.quizTitle}</h3>
              <p className="text-xs text-slate-500">
                Round {activeSession.currentRound} of {activeSession.totalRounds} · Question{' '}
                {activeSession.currentQuestionIndex + 1} of {activeSession.totalQuestions} · Current
                Score: {activeSession.cumulativeScore}
              </p>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
              <button
                onClick={onDiscardSession}
                className="px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
              >
                Discard
              </button>
              <button
                onClick={onResumeSession}
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>Resume Session</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick-Start Sample Topics (Empty State / One-Click Test) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Explore Sample Curricula</h2>
            <p className="text-xs text-slate-500">
              Instantly test the quiz generator with curated scientific and computing material
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SAMPLE_STUDY_MATERIALS.map((sample) => (
            <div
              key={sample.id}
              className="bg-white border border-slate-200 rounded-xl p-5 hover:border-indigo-300 transition-all flex flex-col justify-between group shadow-xs"
            >
              <div className="space-y-2 mb-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                    {sample.category}
                  </span>
                  <span className="text-xs text-indigo-600 font-medium">
                    ~{sample.estimatedQuestions} questions
                  </span>
                </div>
                <h3 className="text-base font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
                  {sample.title}
                </h3>
                <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed">
                  {sample.content}
                </p>
              </div>

              <button
                onClick={() => onSelectSampleTopic(sample)}
                className="w-full py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Load Curriculum & Configure Quiz</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Grid: Saved Quizzes & Recent Results */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Saved Quizzes */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-600" />
              <span>Saved Quizzes</span>
              <span className="text-xs font-normal text-slate-400">({savedQuizzes.length})</span>
            </h2>
          </div>

          {savedQuizzes.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-200 rounded-xl p-8 text-center space-y-3">
              <div className="w-10 h-10 rounded-full bg-slate-100 mx-auto flex items-center justify-center text-slate-400">
                <Layers className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-700">No Quizzes Saved Yet</p>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  Create your first quiz from lecture notes, textbooks, or documents. Your quizzes will
                  be securely preserved here.
                </p>
              </div>
              <button
                onClick={onStartNewQuiz}
                className="mt-2 text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
              >
                Create your first quiz &rarr;
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {savedQuizzes.map((quiz) => (
                <div
                  key={quiz.id}
                  className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4 hover:border-slate-300 transition-colors shadow-xs"
                >
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-sm font-bold text-slate-900 truncate">{quiz.title}</h3>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span>{quiz.totalQuestions} Questions</span>
                      <span aria-hidden="true">·</span>
                      <span>{quiz.roundCount} Rounds</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{quiz.difficulty}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => onDeleteSavedQuiz(quiz.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                      title="Delete saved quiz"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onTakeSavedQuiz(quiz)}
                      className="px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-indigo-700" />
                      <span>Take Quiz</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Quiz Results */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-indigo-600" />
              <span>Recent Results</span>
              <span className="text-xs font-normal text-slate-400">({quizResults.length})</span>
            </h2>
          </div>

          {quizResults.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-200 rounded-xl p-8 text-center space-y-3">
              <div className="w-10 h-10 rounded-full bg-slate-100 mx-auto flex items-center justify-center text-slate-400">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-700">No Assessment History</p>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  When you complete a quiz, your accuracy percentages, round breakdowns, and missed
                  question reviews will appear here.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {quizResults.map((res) => (
                <div
                  key={res.attemptId}
                  className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4 hover:border-slate-300 transition-colors shadow-xs"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 truncate">{res.quizTitle}</h3>
                      {res.isRetry && (
                        <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                          Retry
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">
                        {res.finalScore}/{res.answeredQuestions} ({res.finalPercentage}%)
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(res.completedAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => onDeleteResult(res.attemptId)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                      title="Delete result record"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onReviewResult(res)}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                    >
                      Review
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

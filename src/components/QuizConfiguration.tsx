import React, { useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Settings,
  Layers,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Target,
  BookOpen,
  Cpu,
} from 'lucide-react';
import { StudyMaterial, QuizConfig, DifficultyLevel, AnalysisResult, QuizMode, DistractorMode } from '../types/quiz.js';
import { extractMainConceptsFromText, cleanConceptList } from '../utils/conceptUtils.js';

interface QuizConfigurationProps {
  material: StudyMaterial;
  analysis?: AnalysisResult;
  initialMode?: QuizMode;
  onGenerateQuiz: (config: QuizConfig) => void;
  onBackToMaterial: () => void;
  isGenerating: boolean;
}

export const QuizConfiguration: React.FC<QuizConfigurationProps> = ({
  material,
  analysis,
  initialMode = 'standard',
  onGenerateQuiz,
  onBackToMaterial,
  isGenerating,
}) => {
  const [mode, setMode] = useState<QuizMode>(initialMode);

  // Extract only clean, full main concepts from material text and analysis
  const fromText = extractMainConceptsFromText(material.extractedText);
  const fromDefinitions = analysis?.definitions?.map((d) => d.term) || [];
  const fromAnalysis = analysis?.concepts || [];

  // Prioritize exact definition terms and full text concepts
  const candidateConcepts = fromText.length > 0
    ? [...fromText, ...fromDefinitions]
    : [...fromDefinitions, ...fromAnalysis];

  const availableConceptsList = cleanConceptList(candidateConcepts, material.extractedText);
  if (availableConceptsList.length === 0) {
    availableConceptsList.push('Core Fundamentals');
  }

  const [selectedConcept, setSelectedConcept] = useState<string>(availableConceptsList[0] || 'Core Fundamentals');
  const [customConcept, setCustomConcept] = useState<string>('');
  const [showCustomConceptInput, setShowCustomConceptInput] = useState<boolean>(false);

  const suggestedTotal = mode === 'enforce' ? 4 : analysis ? Math.min(15, Math.max(3, analysis.estimatedQuestionsCapacity)) : 8;

  const [title, setTitle] = useState(
    mode === 'enforce'
      ? `${material.title || 'Curriculum'} — Concept Mastery Drill`
      : material.title || 'Curriculum Quiz'
  );
  const [totalQuestions, setTotalQuestions] = useState<number>(suggestedTotal);
  const [questionsPerRound, setQuestionsPerRound] = useState<number>(4);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('medium');
  const [distractorMode, setDistractorMode] = useState<DistractorMode>('source');
  const [shuffleQuestions, setShuffleQuestions] = useState<boolean>(true);
  const [shuffleOptions, setShuffleOptions] = useState<boolean>(true);
  const [aiInstructions, setAiInstructions] = useState<string>('');

  // Round Count Calculation for Standard Mode
  const safeTotal = Math.max(2, Math.min(30, totalQuestions));
  const safePerRound = Math.max(1, Math.min(15, questionsPerRound));
  const roundCount = Math.ceil(safeTotal / safePerRound);

  // Generate round structure explanation for Standard Mode
  const roundBreakdown: { round: number; count: number }[] = [];
  for (let r = 1; r <= roundCount; r++) {
    const isLast = r === roundCount;
    const remaining = safeTotal - (r - 1) * safePerRound;
    const count = isLast ? remaining : safePerRound;
    roundBreakdown.push({ round: r, count });
  }

  const handleModeChange = (newMode: QuizMode) => {
    setMode(newMode);
    if (newMode === 'enforce') {
      setTitle(`${material.title || 'Curriculum'} — Concept Mastery Drill`);
    } else {
      setTotalQuestions(suggestedTotal);
      setQuestionsPerRound(4);
      setTitle(material.title || 'Curriculum Quiz');
    }
  };

  const activeFocalConcept = showCustomConceptInput && customConcept.trim()
    ? customConcept.trim()
    : selectedConcept || availableConceptsList[0] || 'Core Fundamentals';

  const handleStartGeneration = (e: React.FormEvent) => {
    e.preventDefault();
    const config: QuizConfig = {
      title: title.trim() || (mode === 'enforce' ? `${activeFocalConcept} Mastery Drill` : 'Curriculum Quiz'),
      totalQuestions: mode === 'enforce' ? 4 : safeTotal,
      questionsPerRound: mode === 'enforce' ? 4 : safePerRound,
      difficulty,
      distractorMode,
      shuffleQuestions,
      shuffleOptions,
      aiInstructions: aiInstructions.trim(),
      mode,
      isEndless: mode === 'enforce',
      targetConcept: mode === 'enforce' ? activeFocalConcept : undefined,
      availableConcepts: availableConceptsList,
    };
    onGenerateQuiz(config);
  };

  const DIRECTIVE_PRESETS = [
    { label: 'AWS Examiner', prompt: 'Behave like an AWS examiner: set professional AWS-style certification questions with realistic cloud scenarios, architecture requirements, security responsibilities, and cost considerations.' },
    { label: 'Medical Board', prompt: 'Behave like a strict medical board examiner: focus on clinical diagnoses, differential reasoning, interpretation of findings, and evidence-based decisions.' },
    { label: 'Senior Tech Interviewer', prompt: 'Act like a senior technical interviewer: emphasize practical problem-solving, system design, debugging, implementation trade-offs, and realistic professional dilemmas.' },
    { label: 'University Professor', prompt: 'Behave like a university professor: test conceptual depth, critical thinking, interpretation, synthesis, application of theories, and academic reasoning.' },
    { label: 'DevOps Incident Lead', prompt: 'Behave like a DevOps incident lead: format questions around incident diagnosis, operational priorities, service reliability, monitoring, and remediation trade-offs.' },
    { label: 'Science Teacher', prompt: 'Behave like a science teacher: test scientific concepts, experimental interpretation, cause-and-effect relationships, scientific evidence, and application of principles.' },
    { label: 'Software Engineer', prompt: 'Behave like a principal software engineer: test technical feasibility, architectural design patterns, component interactions, and engineering trade-offs.' },
    { label: 'Law Examiner', prompt: 'Behave like a law examiner: test statutory interpretation, legal reasoning, application of precedent, and case analysis.' },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <button
          onClick={onBackToMaterial}
          disabled={isGenerating}
          className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors mb-2 cursor-pointer flex items-center gap-1 disabled:opacity-50"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Material Input</span>
        </button>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Step 2: Quiz Configuration
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          {mode === 'enforce'
            ? 'Set up your endless concept drill. The AI will ask repeatless questions until you press "I now get it".'
            : 'Customize question allocation, round progression, difficulty, and delivery mechanics'}
        </p>
      </div>

      {/* Mode Selector Tabs */}
      <div className="bg-slate-100 p-1.5 rounded-2xl flex items-center gap-1">
        <button
          type="button"
          onClick={() => handleModeChange('standard')}
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
            mode === 'standard'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Layers className="w-3.5 h-3.5 text-indigo-600" />
          <span>Standard Quiz (Curriculum Wide)</span>
        </button>

        <button
          type="button"
          onClick={() => handleModeChange('enforce')}
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
            mode === 'enforce'
              ? 'bg-amber-400 text-amber-950 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Target className="w-3.5 h-3.5 text-amber-900" />
          <span>Enforce Mode (Endless Concept Drill)</span>
        </button>
      </div>

      <form onSubmit={handleStartGeneration} className="space-y-6">
        {/* Enforce Mode Focal Concept Selection Card */}
        {mode === 'enforce' && (
          <div className="bg-gradient-to-r from-amber-50 via-amber-100/40 to-orange-50 border-2 border-amber-300 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-amber-200/80 pb-3">
              <div className="flex items-center gap-2 text-amber-950 font-bold text-sm">
                <Target className="w-4 h-4 text-amber-700" />
                <span>Target Focal Concept to Enforce</span>
              </div>
              <span className="text-[11px] font-bold px-2.5 py-0.5 bg-amber-500 text-white rounded-full shadow-2xs">
                ∞ Endless Repeatless Stream
              </span>
            </div>

            <p className="text-xs text-amber-900 leading-relaxed">
              Select the initial concept you want to master. The AI will ask endless, repeatless questions probing every angle of this concept until you press <strong>"I now get it"</strong>. You can also switch concepts at any time during the drill!
            </p>

            <div className="space-y-2">
              <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider block">
                Choose Concept to Drill First:
              </span>
              <div className="flex flex-wrap gap-2">
                {availableConceptsList.map((concept, idx) => {
                  const isSelected = !showCustomConceptInput && selectedConcept === concept;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setSelectedConcept(concept);
                        setShowCustomConceptInput(false);
                      }}
                      className={`text-xs px-3.5 py-2 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        isSelected
                          ? 'bg-amber-600 text-white shadow-xs ring-2 ring-amber-400'
                          : 'bg-white text-slate-800 border border-amber-300 hover:bg-amber-100/80 shadow-2xs'
                      }`}
                    >
                      {isSelected && <CheckCircle2 className="w-3.5 h-3.5" />}
                      <span>{concept}</span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setShowCustomConceptInput(!showCustomConceptInput)}
                  className={`text-xs px-3 py-2 rounded-xl font-bold transition-all cursor-pointer ${
                    showCustomConceptInput
                      ? 'bg-amber-700 text-white'
                      : 'bg-amber-200/80 text-amber-950 border border-amber-300 hover:bg-amber-300'
                  }`}
                >
                  {showCustomConceptInput ? 'Using Custom Concept' : '+ Custom Concept'}
                </button>
              </div>

              {showCustomConceptInput && (
                <div className="pt-2 animate-in fade-in duration-150">
                  <input
                    type="text"
                    placeholder="Type custom concept name (e.g., Loose Coupling, S3 Lifecycle Policies)..."
                    value={customConcept}
                    onChange={(e) => setCustomConcept(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 bg-white border border-amber-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 font-medium"
                  />
                </div>
              )}
            </div>

            <div className="p-3 bg-amber-100/60 rounded-xl border border-amber-200 text-xs text-amber-950 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                Active Target: <strong className="font-bold underline">{activeFocalConcept}</strong>. The drill will continue seamlessly until you press <strong>"I now get it"</strong>.
              </span>
            </div>
          </div>
        )}

        {/* Quiz Title */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-2">
          <label htmlFor="quiz-title-input" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
            {mode === 'enforce' ? 'Drill Session Title' : 'Quiz Title'}
          </label>
          <input
            id="quiz-title-input"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all text-slate-900 font-medium"
          />
        </div>

        {/* Standard Mode Only: Question Allocation & Round Controls */}
        {mode === 'standard' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-6">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-600" />
              <span>Question Allocation & Round Architecture</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Total Questions */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="total-questions-input" className="text-xs font-semibold text-slate-700 block">
                    Total Questions
                  </label>
                  <span className="text-xs font-mono font-bold text-indigo-600">
                    {safeTotal}
                  </span>
                </div>
                <input
                  id="total-questions-input"
                  type="range"
                  min={2}
                  max={25}
                  value={safeTotal}
                  onChange={(e) => setTotalQuestions(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                  <span>2 min</span>
                  <span>25 max</span>
                </div>
              </div>

              {/* Questions Per Round */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="questions-per-round-input" className="text-xs font-semibold text-slate-700">
                    Questions per Round
                  </label>
                  <span className="text-xs font-mono font-bold text-indigo-600">
                    {safePerRound}
                  </span>
                </div>
                <input
                  id="questions-per-round-input"
                  type="range"
                  min={1}
                  max={10}
                  value={safePerRound}
                  onChange={(e) => setQuestionsPerRound(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                  <span>1 min</span>
                  <span>10 max</span>
                </div>
              </div>
            </div>

            {/* Explanation Banner */}
            <div className="p-4 bg-indigo-50/60 border border-indigo-100 rounded-xl space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-indigo-950">
                  Progression Breakdown:{' '}
                  <strong className="text-indigo-700 font-bold">{roundCount} Rounds Total</strong>
                </span>
                <span className="text-indigo-600 font-mono text-[11px]">
                  ceil({safeTotal} / {safePerRound}) = {roundCount}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {roundBreakdown.map((rb) => (
                  <span
                    key={rb.round}
                    className="px-2.5 py-1 bg-white border border-indigo-200/80 rounded-md text-indigo-900 font-medium"
                  >
                    Round {rb.round}: {rb.count} {rb.count === 1 ? 'question' : 'questions'}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Difficulty Selection */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-3">
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
            Difficulty Level
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {(['easy', 'medium', 'hard', 'mixed'] as DifficultyLevel[]).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setDifficulty(level)}
                className={`py-2.5 px-3 rounded-lg text-xs font-semibold capitalize border transition-all cursor-pointer ${
                  difficulty === level
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {level === 'mixed' ? 'Mixed (Adaptive)' : level}
              </button>
            ))}
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 leading-relaxed space-y-1">
            {difficulty === 'easy' && (
              <p>
                <strong className="text-emerald-700 font-bold">Easy Difficulty:</strong> The answer remains as it is in wording but different in order, and wrong answers are obvious.
              </p>
            )}
            {difficulty === 'medium' && (
              <p>
                <strong className="text-amber-700 font-bold">Medium Difficulty:</strong> The manner of the question alternates but the main concept remains the same in wording but not questioning order. The right answer changes word order.
              </p>
            )}
            {difficulty === 'hard' && (
              <p>
                <strong className="text-rose-700 font-bold">Hard Difficulty:</strong> The answer is structured completely differently but key terms remain as it is in wording but not questioning order, and the wrong answers are so close to the correct answer that it becomes confusing to identify.
              </p>
            )}
            {difficulty === 'mixed' && (
              <p>
                <strong className="text-indigo-700 font-bold">Mixed (Adaptive):</strong> Blends Easy (wording preserved in different order, obvious distractors), Medium (alternating question manner, right answer word order changed), and Hard (restructured answer with key terms intact, confusingly close distractors).
              </p>
            )}
          </div>
        </div>

        {/* Quiz Distractor Generation System (Mutually Exclusive Modes) */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <Settings className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Quiz Distractor Generation System
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Mutually exclusive wrong-answer generation. Determines where distractors originate, separate from difficulty.
              </p>
            </div>
            <span
              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border self-start sm:self-auto ${
                distractorMode === 'source'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-indigo-50 text-indigo-800 border-indigo-200'
              }`}
            >
              {distractorMode === 'source' ? 'Mode A: Source-Based' : 'Mode B: AI-Generated'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
            {/* Mode A: Source-Based */}
            <button
              type="button"
              onClick={() => setDistractorMode('source')}
              className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between space-y-3 relative ${
                distractorMode === 'source'
                  ? 'bg-emerald-50/60 border-emerald-600 shadow-xs ring-2 ring-emerald-500/10'
                  : 'bg-slate-50/70 border-slate-200 hover:border-slate-300 hover:bg-white text-slate-700'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                    <BookOpen className={`w-4 h-4 ${distractorMode === 'source' ? 'text-emerald-700' : 'text-slate-500'}`} />
                    <span>Source-Based Mode</span>
                  </div>
                  <div
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      distractorMode === 'source' ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300 bg-white'
                    }`}
                  >
                    {distractorMode === 'source' && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                  </div>
                </div>

                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                  Obtain Wrong Answers from Notes
                </div>

                <p className="text-xs text-slate-600 leading-relaxed pt-1">
                  Preserves the target concept's definition as the correct answer. The <strong>3 wrong answers are selected directly from definitions of other concepts</strong> in your uploaded material. Factual meaning is preserved without inventing claims.
                </p>
              </div>

              <div className="pt-2 border-t border-slate-200/70 text-[11px] text-emerald-900 bg-emerald-100/50 p-2 rounded-lg leading-snug">
                <strong>Example:</strong> Testing AWS CloudTrail? Distractors will be real definitions of AWS Config, Amazon CloudWatch, and AWS Artifact from your notes.
              </div>
            </button>

            {/* Mode B: AI-Generated */}
            <button
              type="button"
              onClick={() => setDistractorMode('ai')}
              className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between space-y-3 relative ${
                distractorMode === 'ai'
                  ? 'bg-indigo-50/60 border-indigo-600 shadow-xs ring-2 ring-indigo-500/10'
                  : 'bg-slate-50/70 border-slate-200 hover:border-slate-300 hover:bg-white text-slate-700'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                    <Cpu className={`w-4 h-4 ${distractorMode === 'ai' ? 'text-indigo-700' : 'text-slate-500'}`} />
                    <span>AI-Generated Mode</span>
                  </div>
                  <div
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      distractorMode === 'ai' ? 'border-indigo-600 bg-indigo-600' : 'border-slate-300 bg-white'
                    }`}
                  >
                    {distractorMode === 'ai' && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                  </div>
                </div>

                <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-800">
                  Generate Wrong Answers with AI
                </div>

                <p className="text-xs text-slate-600 leading-relaxed pt-1">
                  Preserves the original definition as correct. <strong>Generates 3 new, plausible domain distractors</strong>, realistic misconceptions, and near-miss alternatives tailored to the concept's subject area and active persona.
                </p>
              </div>

              <div className="pt-2 border-t border-slate-200/70 text-[11px] text-indigo-900 bg-indigo-100/50 p-2 rounded-lg leading-snug">
                <strong>Example:</strong> Constructs domain misconceptions (e.g. confusing auditing with monitoring, or configuration tracking with access control).
              </div>
            </button>
          </div>

          {/* Mode Guarantee Strip */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              {distractorMode === 'source' ? (
                <>
                  <strong>Source-Based Rule Enforced:</strong> Distractors will originate strictly from other concept definitions in your notes. No fabricated content will be introduced.
                </>
              ) : (
                <>
                  <strong>AI Distractor Rule Enforced:</strong> Distractors will be domain-authentic misconceptions and plausible alternatives synthesized to test conceptual boundaries.
                </>
              )}
            </span>
          </div>
        </div>

        {/* Custom AI Generation Directives (Prominent Persona & Behavior Setter) */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <label htmlFor="ai-instructions-input" className="text-sm font-bold text-slate-900 uppercase tracking-wider block">
                Custom AI Generation Directives
              </label>
            </div>
            {aiInstructions.trim() && (
              <span className="text-[11px] font-bold px-2.5 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full self-start sm:self-auto">
                Custom Persona Active
              </span>
            )}
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Make the AI behave like how you want! For example, insert <code className="bg-slate-100 px-1.5 py-0.5 rounded text-indigo-700 font-mono font-semibold">behave like an AWS examiner</code> and the AI will set the questions like an authentic AWS exam with realistic architecture trade-offs and scenarios.
          </p>

          {/* Quick preset chips */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
              Quick Persona Presets:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {DIRECTIVE_PRESETS.map((preset, pIdx) => {
                const isActive = aiInstructions === preset.prompt;
                return (
                  <button
                    key={pIdx}
                    type="button"
                    onClick={() => setAiInstructions(preset.prompt)}
                    className={`text-xs px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer font-medium flex items-center gap-1 ${
                      isActive
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs font-semibold'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-900'
                    }`}
                  >
                    <span>{preset.label}</span>
                  </button>
                );
              })}
              {aiInstructions && (
                <button
                  type="button"
                  onClick={() => setAiInstructions('')}
                  className="text-xs px-2 py-1.5 rounded-lg text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <textarea
            id="ai-instructions-input"
            rows={3}
            value={aiInstructions}
            onChange={(e) => setAiInstructions(e.target.value)}
            placeholder="e.g. behave like an AWS examiner: format questions with multi-service architecture scenarios, high-availability trade-offs, and cost-effective design constraints..."
            className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 text-slate-900 placeholder:text-slate-400 font-medium leading-relaxed resize-y"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-4">
          <button
            type="button"
            onClick={onBackToMaterial}
            disabled={isGenerating}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            Back
          </button>

          <button
            type="submit"
            disabled={isGenerating}
            className={`px-7 py-3 text-sm font-semibold text-white disabled:opacity-60 rounded-xl transition-all shadow-sm hover:shadow flex items-center gap-2 cursor-pointer ${
              mode === 'enforce'
                ? 'bg-amber-600 hover:bg-amber-700'
                : 'bg-indigo-600 hover:bg-indigo-700'
            }`}
          >
            {isGenerating ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>
                  {mode === 'enforce'
                    ? 'Launching Endless Drill...'
                    : 'Generating Validated Questions...'}
                </span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>
                  {mode === 'enforce'
                    ? `Launch Endless Drill on "${activeFocalConcept}"`
                    : 'Generate Questions with AI'}
                </span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar.tsx';
import { HomeDashboard } from './components/HomeDashboard.tsx';
import { MaterialInput } from './components/MaterialInput.tsx';
import { QuizConfiguration } from './components/QuizConfiguration.tsx';
import { QuestionReview } from './components/QuestionReview.tsx';
import { QuizPlayer } from './components/QuizPlayer.tsx';
import { RoundSummary } from './components/RoundSummary.tsx';
import { FinalResults } from './components/FinalResults.tsx';
import {
  AppState,
  StudyMaterial,
  QuizConfig,
  Quiz,
  Question,
  PlayerQuestion,
  AnswerSubmissionResult,
  RoundSummaryData,
  QuizResultsData,
  AnalysisResult,
  QuizMode,
} from './types/quiz.ts';
import { storageService, ActiveSession } from './services/storage.ts';
import { apiService } from './services/api.ts';
import { SampleTopic } from './data/sampleMaterial.ts';

export default function App() {
  const [appState, setAppState] = useState<AppState>('home');
  const [quizMode, setQuizMode] = useState<QuizMode>('standard');
  const [aiConfigured, setAiConfigured] = useState<boolean>(true);

  // Storage data
  const [savedQuizzes, setSavedQuizzes] = useState<Quiz[]>([]);
  const [quizResults, setQuizResults] = useState<QuizResultsData[]>([]);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);

  // Workflow data
  const [currentMaterial, setCurrentMaterial] = useState<StudyMaterial | null>(null);
  const [materialAnalysis, setMaterialAnalysis] = useState<AnalysisResult | undefined>();
  const [currentQuiz, setCurrentQuiz] = useState<Quiz | null>(null);
  const [generationWarnings, setGenerationWarnings] = useState<string[]>([]);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  // Active Player state
  const [currentAttemptId, setCurrentAttemptId] = useState<string | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<PlayerQuestion | null>(null);
  const [isSwitchingConcept, setIsSwitchingConcept] = useState<boolean>(false);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [currentFeedback, setCurrentFeedback] = useState<AnswerSubmissionResult | null>(null);
  const [isSubmittingAnswer, setIsSubmittingAnswer] = useState<boolean>(false);
  const [cumulativeScore, setCumulativeScore] = useState<number>(0);
  const [roundScore, setRoundScore] = useState<number>(0);
  const [totalAnswered, setTotalAnswered] = useState<number>(0);

  // Summary and Results state
  const [roundSummaryData, setRoundSummaryData] = useState<RoundSummaryData | null>(null);
  const [finalResultsData, setFinalResultsData] = useState<QuizResultsData | null>(null);
  const [isRetryingMissed, setIsRetryingMissed] = useState<boolean>(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  // Initialize status and stored data
  useEffect(() => {
    // 1. Fetch server AI status
    apiService
      .getStatus()
      .then((status) => {
        setAiConfigured(status.aiConfigured);
      })
      .catch((err) => {
        console.warn('Status fetch error:', err);
      });

    // 2. Load stored quizzes and results
    setSavedQuizzes(storageService.getSavedQuizzes());
    setQuizResults(storageService.getQuizResultsList());

    // 3. Check for any interrupted active session
    const existingSession = storageService.getActiveSession();
    if (existingSession) {
      setActiveSession(existingSession);
    }
  }, []);

  // Save session to storage when state changes during quiz play
  const syncActiveSession = (
    state: 'in_progress' | 'feedback' | 'round_summary',
    question: PlayerQuestion,
    feedback?: AnswerSubmissionResult | null,
    selectedOpt?: string | null,
    overrides?: { quiz?: Quiz; attemptId?: string; cumulativeScore?: number }
  ) => {
    const activeQuiz = overrides?.quiz ?? currentQuiz;
    const activeAttemptId = overrides?.attemptId ?? currentAttemptId;
    const activeScore = overrides?.cumulativeScore ?? cumulativeScore;
    if (!activeQuiz || !activeAttemptId) return;

    const session: ActiveSession = {
      quizId: activeQuiz.id,
      attemptId: activeAttemptId,
      quizTitle: activeQuiz.title,
      appState: state,
      currentRound: question.roundNumber,
      totalRounds: Math.ceil(activeQuiz.questions.length / Math.max(1, activeQuiz.questionsPerRound || 4)),
      currentQuestionIndex: question.questionNumber - 1,
      totalQuestions: question.totalQuestions,
      currentQuestion: question,
      currentFeedback: feedback || undefined,
      selectedOptionId: selectedOpt || undefined,
      cumulativeScore: activeScore,
      lastUpdated: new Date().toISOString(),
      mode: activeQuiz.mode,
      isEndless: activeQuiz.mode === 'enforce' || activeQuiz.isEndless,
      aiInstructions: activeQuiz.aiInstructions,
      targetConcept: activeQuiz.targetConcept,
      availableConcepts: activeQuiz.availableConcepts,
    };

    storageService.saveActiveSession(session);
    setActiveSession(session);
  };

  // Resume unfinished session
  const handleResumeSession = async () => {
    if (!activeSession) return;
    setGlobalError(null);

    try {
      // Find the quiz from saved quizzes or fetch it
      let quiz = savedQuizzes.find((q) => q.id === activeSession.quizId);
      if (!quiz) {
        const res = await fetch(`/api/quiz/${activeSession.quizId}`);
        if (res.ok) {
          quiz = await res.json();
        }
      }

      if (!quiz) {
        throw new Error('Associated quiz was not found.');
      }

      // Ensure backend has both the quiz and attempt state (handles server restarts)
      await apiService.restoreAttempt(quiz.id, activeSession.attemptId, quiz, {
        currentQuestionIndex: activeSession.currentQuestionIndex,
        currentRound: activeSession.currentRound,
        cumulativeScore: activeSession.cumulativeScore,
        currentQuestionId: activeSession.currentQuestion?.id,
        isRetry: activeSession.isRetry,
        isEndless: activeSession.isEndless,
        masteredConcepts: activeSession.masteredConcepts,
      });

      setCurrentQuiz(quiz);
      setCurrentAttemptId(activeSession.attemptId);
      setCurrentQuestion(activeSession.currentQuestion);
      setCumulativeScore(activeSession.cumulativeScore);

      if (activeSession.currentFeedback) {
        setCurrentFeedback(activeSession.currentFeedback);
        setSelectedOptionId(activeSession.selectedOptionId || null);
        setAppState('feedback');
      } else {
        setCurrentFeedback(null);
        setSelectedOptionId(null);
        setAppState('in_progress');
      }
    } catch (err: any) {
      console.warn('Failed to resume session:', err);
      storageService.clearActiveSession();
      setActiveSession(null);
      setGlobalError('Could not restore the previous session. You can start a new quiz.');
      setAppState('home');
    }
  };

  const handleDiscardSession = () => {
    storageService.clearActiveSession();
    setActiveSession(null);
  };

  // Start new quiz creation (Standard mode)
  const handleStartNewQuiz = () => {
    setQuizMode('standard');
    setCurrentMaterial(null);
    setMaterialAnalysis(undefined);
    setCurrentQuiz(null);
    setGlobalError(null);
    setAppState('material');
  };

  // Start Enforce Mode (Concept Drill)
  const handleStartEnforceMode = () => {
    setQuizMode('enforce');
    setCurrentMaterial(null);
    setMaterialAnalysis(undefined);
    setCurrentQuiz(null);
    setGlobalError(null);
    setAppState('material');
  };

  // Quick load from sample topic
  const handleSelectSampleTopic = (sample: SampleTopic) => {
    const material: StudyMaterial = {
      id: `mat_sample_${sample.id}`,
      title: sample.title,
      inputType: 'paste',
      rawText: sample.content,
      extractedText: sample.content,
      sourceItems: [sample.content],
      createdAt: new Date().toISOString(),
    };
    setCurrentMaterial(material);
    setGlobalError(null);
    setAppState('material');
  };

  // From Material Input to Config
  const handleProceedToConfig = (material: StudyMaterial, analysis?: AnalysisResult) => {
    setCurrentMaterial(material);
    if (analysis) {
      setMaterialAnalysis(analysis);
    }
    setAppState('config');
  };

  // Execute AI generation
  const handleGenerateQuiz = async (config: QuizConfig) => {
    if (!currentMaterial) return;

    setIsGenerating(true);
    setGlobalError(null);

    try {
      const response = await apiService.generateQuiz(
        {
          title: currentMaterial.title,
          text: currentMaterial.extractedText,
          inputType: currentMaterial.inputType,
        },
        config
      );

      setCurrentQuiz(response.quiz);
      setGenerationWarnings(response.warnings || []);
      setIsDemoMode(!!response.isDemoMode);
      setAppState('review');
    } catch (err: any) {
      console.error('Generation failed:', err);
      setGlobalError(err?.message || 'Failed to generate quiz questions. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Start quiz from Review screen
  const handleStartQuiz = async (updatedQuiz: Quiz) => {
    setGlobalError(null);
    try {
      // Save updated questions to backend (passing updatedQuiz in case server restarted)
      const saved = await apiService.updateQuestions(updatedQuiz.id, updatedQuiz.questions, updatedQuiz);
      setCurrentQuiz(saved);

      // Save to local storage
      storageService.saveQuiz(saved);
      setSavedQuizzes(storageService.getSavedQuizzes());

      // Start attempt on backend
      const attemptRes = await apiService.startAttempt(saved.id, saved);

      setCurrentAttemptId(attemptRes.attempt.id);
      setCurrentQuestion(attemptRes.firstQuestion);
      setSelectedOptionId(null);
      setCurrentFeedback(null);
      setCumulativeScore(0);
      setRoundScore(0);
      setTotalAnswered(0);

      setAppState('in_progress');

      // Sync active session
      syncActiveSession('in_progress', attemptRes.firstQuestion, null, null, {
        quiz: saved,
        attemptId: attemptRes.attempt.id,
        cumulativeScore: 0,
      });
    } catch (err: any) {
      console.error('Failed to start quiz:', err);
      setGlobalError(err?.message || 'Failed to start quiz attempt.');
    }
  };

  // Return to Quiz Configuration from active quiz
  const handleReturnToConfig = () => {
    if (!currentMaterial && currentQuiz) {
      const material: StudyMaterial = {
        id: `mat_${Date.now()}`,
        title: currentQuiz.title,
        inputType: 'paste',
        rawText: currentQuiz.studyMaterialText || '',
        extractedText: currentQuiz.studyMaterialText || '',
        sourceItems: [currentQuiz.studyMaterialText || ''],
        createdAt: new Date().toISOString(),
      };
      setCurrentMaterial(material);
    }
    setAppState('config');
  };

  // Take an already saved quiz from the dashboard
  const handleTakeSavedQuiz = async (quiz: Quiz) => {
    setGlobalError(null);
    setCurrentQuiz(quiz);
    try {
      const attemptRes = await apiService.startAttempt(quiz.id, quiz);
      setCurrentAttemptId(attemptRes.attempt.id);
      setCurrentQuestion(attemptRes.firstQuestion);
      setSelectedOptionId(null);
      setCurrentFeedback(null);
      setCumulativeScore(0);
      setRoundScore(0);
      setTotalAnswered(0);

      setAppState('in_progress');
      syncActiveSession('in_progress', attemptRes.firstQuestion, null, null, {
        quiz,
        attemptId: attemptRes.attempt.id,
        cumulativeScore: 0,
      });
    } catch (err: any) {
      console.error('Failed to take saved quiz:', err);
      setGlobalError(err?.message || 'Failed to start quiz attempt.');
    }
  };

  const handleDeleteSavedQuiz = (quizId: string) => {
    storageService.deleteSavedQuiz(quizId);
    setSavedQuizzes(storageService.getSavedQuizzes());
    if (activeSession?.quizId === quizId) {
      handleDiscardSession();
    }
  };

  // Submit Answer to server
  const handleSubmitAnswer = async (optionId: string) => {
    if (!currentQuiz || !currentAttemptId || !currentQuestion || isSubmittingAnswer) return;

    setIsSubmittingAnswer(true);
    try {
      const feedback = await apiService.submitAnswer(
        currentQuiz.id,
        currentAttemptId,
        currentQuestion.id,
        optionId
      );

      setCurrentFeedback(feedback);
      setCumulativeScore(feedback.cumulativeScore);
      setRoundScore(feedback.roundScore);
      setTotalAnswered(feedback.cumulativeAnswered);
      setAppState('feedback');

      syncActiveSession('feedback', currentQuestion, feedback, optionId, {
        cumulativeScore: feedback.cumulativeScore,
      });
    } catch (err: any) {
      console.error('Failed to submit answer:', err);
      setGlobalError(err?.message || 'Failed to submit answer.');
    } finally {
      setIsSubmittingAnswer(false);
    }
  };

  // Advance to Next Question, Round Summary, or Final Results
  const handleAdvance = async () => {
    if (!currentQuiz || !currentAttemptId) return;

    try {
      const advanceRes = await apiService.advanceAttempt(currentQuiz.id, currentAttemptId);

      if (advanceRes.state === 'round_summary' && advanceRes.roundSummary) {
        setRoundSummaryData(advanceRes.roundSummary);
        setAppState('round_summary');
      } else if (advanceRes.state === 'in_progress' && advanceRes.nextQuestion) {
        setCurrentQuestion(advanceRes.nextQuestion);
        setSelectedOptionId(null);
        setCurrentFeedback(null);
        setAppState('in_progress');
        syncActiveSession('in_progress', advanceRes.nextQuestion, null, null);
      } else {
        // Quiz completed
        handleShowFinalResults();
      }
    } catch (err: any) {
      console.error('Failed to advance quiz:', err);
      setGlobalError(err?.message || 'Failed to advance to next question.');
    }
  };

  // Start next round from Round Summary
  const handleContinueNextRound = async () => {
    if (!currentQuiz || !currentAttemptId) return;

    try {
      const nextRoundRes = await apiService.startNextRound(currentQuiz.id, currentAttemptId);
      setCurrentQuestion(nextRoundRes.nextQuestion);
      setSelectedOptionId(null);
      setCurrentFeedback(null);
      setRoundScore(0);
      setAppState('in_progress');
      syncActiveSession('in_progress', nextRoundRes.nextQuestion, null, null);
    } catch (err: any) {
      console.error('Failed to start next round:', err);
      setGlobalError(err?.message || 'Failed to start next round.');
    }
  };

  // Fetch final results
  const handleShowFinalResults = async () => {
    if (!currentQuiz || !currentAttemptId) return;

    try {
      const results = await apiService.getResults(currentQuiz.id, currentAttemptId);
      setFinalResultsData(results);

      // Save results to history
      storageService.saveQuizResult(results);
      setQuizResults(storageService.getQuizResultsList());

      // Clear active session once completed
      storageService.clearActiveSession();
      setActiveSession(null);

      setAppState('completed');
    } catch (err: any) {
      console.error('Failed to fetch final results:', err);
      setGlobalError(err?.message || 'Failed to compile results.');
    }
  };

  // Retry missed questions
  const handleRetryMissed = async () => {
    const quizForRetry =
      currentQuiz || savedQuizzes.find((q) => q.id === finalResultsData?.quizId) || null;
    const attemptIdForRetry = currentAttemptId || finalResultsData?.attemptId || null;
    if (!quizForRetry || !attemptIdForRetry) {
      setGlobalError('Original quiz data is no longer available to retry missed questions.');
      return;
    }

    setGlobalError(null);
    setIsRetryingMissed(true);
    try {
      const missedIds = finalResultsData?.missedQuestions.map((m) => m.questionId);
      const retryRes = await apiService.retryMissed(
        quizForRetry.id,
        attemptIdForRetry,
        quizForRetry,
        missedIds
      );

      setCurrentQuiz(quizForRetry);
      setCurrentAttemptId(retryRes.newAttempt.id);
      setCurrentQuestion(retryRes.firstQuestion);
      setSelectedOptionId(null);
      setCurrentFeedback(null);
      setCumulativeScore(0);
      setRoundScore(0);
      setTotalAnswered(0);

      setAppState('in_progress');
      syncActiveSession('in_progress', retryRes.firstQuestion, null, null, {
        quiz: quizForRetry,
        attemptId: retryRes.newAttempt.id,
        cumulativeScore: 0,
      });
    } catch (err: any) {
      console.error('Failed to retry missed questions:', err);
      setGlobalError(err?.message || 'Failed to prepare retry session.');
    } finally {
      setIsRetryingMissed(false);
    }
  };

  // Restart entire quiz
  const handleRestartQuiz = async () => {
    const quizToRestart =
      currentQuiz || savedQuizzes.find((q) => q.id === finalResultsData?.quizId) || null;
    if (!quizToRestart) {
      setGlobalError('Original quiz data is no longer available to restart.');
      return;
    }
    setGlobalError(null);
    try {
      const attemptRes = await apiService.startAttempt(quizToRestart.id, quizToRestart);
      setCurrentQuiz(quizToRestart);
      setCurrentAttemptId(attemptRes.attempt.id);
      setCurrentQuestion(attemptRes.firstQuestion);
      setSelectedOptionId(null);
      setCurrentFeedback(null);
      setCumulativeScore(0);
      setRoundScore(0);
      setTotalAnswered(0);

      setAppState('in_progress');
      syncActiveSession('in_progress', attemptRes.firstQuestion, null, null, {
        quiz: quizToRestart,
        attemptId: attemptRes.attempt.id,
        cumulativeScore: 0,
      });
    } catch (err: any) {
      console.error('Failed to restart quiz:', err);
      setGlobalError(err?.message || 'Failed to restart quiz.');
    }
  };

  const handleSwitchConcept = async (newConcept: string) => {
    if (!currentQuiz || !currentAttemptId) return;

    setIsSwitchingConcept(true);
    setGlobalError(null);
    try {
      const result = await apiService.switchConcept(
        currentQuiz.id,
        currentAttemptId,
        newConcept,
        currentMaterial?.extractedText
      );

      // Update quiz state with new target concept
      setCurrentQuiz((prev) =>
        prev ? { ...prev, targetConcept: newConcept } : null
      );
      setCurrentQuestion(result.firstQuestion);
      setSelectedOptionId(null);
      setCurrentFeedback(null);
      setRoundScore(0);
      setAppState('in_progress');
      syncActiveSession('in_progress', result.firstQuestion, null, null);
    } catch (err: any) {
      console.error('Failed to switch concept:', err);
      setGlobalError(err?.message || `Failed to switch to concept "${newConcept}".`);
    } finally {
      setIsSwitchingConcept(false);
    }
  };

  const handleMasterConcept = async () => {
    if (!currentQuiz || !currentAttemptId) return;

    try {
      const results = await apiService.masterConcept(currentQuiz.id, currentAttemptId);
      setFinalResultsData(results);
      storageService.saveQuizResult(results);
      setQuizResults(storageService.getQuizResultsList());
      storageService.clearActiveSession();
      setActiveSession(null);
      setAppState('completed');
    } catch (err: any) {
      console.error('Failed to conclude concept mastery:', err);
      setGlobalError(err?.message || 'Failed to complete concept mastery.');
    }
  };

  const handleReviewResult = (result: QuizResultsData) => {
    const matchedQuiz = savedQuizzes.find((q) => q.id === result.quizId) || null;
    if (matchedQuiz) {
      setCurrentQuiz(matchedQuiz);
    }
    setCurrentAttemptId(result.attemptId);
    setFinalResultsData(result);
    setGlobalError(null);
    setAppState('completed');
  };

  const handleDeleteResult = (attemptId: string) => {
    storageService.deleteQuizResult(attemptId);
    setQuizResults(storageService.getQuizResultsList());
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      <Navbar
        currentView={appState}
        onNavigateHome={() => setAppState('home')}
        onNewQuiz={handleStartNewQuiz}
        hasActiveSession={!!activeSession}
        onResumeQuiz={handleResumeSession}
        aiConfigured={aiConfigured}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        {/* Global Error Banner */}
        {globalError && (
          <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center justify-between">
            <span>{globalError}</span>
            <button
              onClick={() => setGlobalError(null)}
              className="text-rose-600 font-semibold hover:underline cursor-pointer ml-3"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Screen 1: Home Dashboard */}
        {appState === 'home' && (
          <HomeDashboard
            onStartNewQuiz={handleStartNewQuiz}
            onStartEnforceMode={handleStartEnforceMode}
            onSelectSampleTopic={handleSelectSampleTopic}
            activeSession={activeSession}
            onResumeSession={handleResumeSession}
            onDiscardSession={handleDiscardSession}
            savedQuizzes={savedQuizzes}
            onTakeSavedQuiz={handleTakeSavedQuiz}
            onDeleteSavedQuiz={handleDeleteSavedQuiz}
            quizResults={quizResults}
            onReviewResult={handleReviewResult}
            onDeleteResult={handleDeleteResult}
            aiConfigured={aiConfigured}
          />
        )}

        {/* Screen 2: Add Learning Material */}
        {appState === 'material' && (
          <MaterialInput
            initialTitle={currentMaterial?.title || ''}
            initialText={currentMaterial?.extractedText || ''}
            mode={quizMode}
            onProceedToConfig={handleProceedToConfig}
            onBackToDashboard={() => setAppState('home')}
          />
        )}

        {/* Screen 3: Quiz Configuration */}
        {appState === 'config' && currentMaterial && (
          <QuizConfiguration
            material={currentMaterial}
            analysis={materialAnalysis}
            initialMode={quizMode}
            onGenerateQuiz={handleGenerateQuiz}
            onBackToMaterial={() => setAppState('material')}
            isGenerating={isGenerating}
          />
        )}

        {/* Screen 4: Question Review */}
        {appState === 'review' && currentQuiz && (
          <QuestionReview
            quiz={currentQuiz}
            warnings={generationWarnings}
            isDemoMode={isDemoMode}
            onStartQuiz={handleStartQuiz}
            onBackToConfig={() => setAppState('config')}
          />
        )}

        {/* Screen 5: Quiz Player & Immediate Feedback */}
        {(appState === 'in_progress' || appState === 'feedback') && currentQuiz && currentQuestion && (
          <QuizPlayer
            quizTitle={currentQuiz.title}
            question={currentQuestion}
            onSubmitAnswer={handleSubmitAnswer}
            onAdvance={handleAdvance}
            feedback={currentFeedback}
            selectedOptionId={selectedOptionId}
            onSelectOption={setSelectedOptionId}
            isSubmitting={isSubmittingAnswer}
            cumulativeScore={cumulativeScore}
            roundScore={roundScore}
            totalAnswered={totalAnswered}
            onMasterConcept={handleMasterConcept}
            onSwitchConcept={handleSwitchConcept}
            isSwitchingConcept={isSwitchingConcept}
            availableConcepts={currentQuiz.availableConcepts}
            masteredConcepts={finalResultsData?.masteredConcepts || []}
            studyMaterialText={currentQuiz.studyMaterialText}
            onReturnToConfig={handleReturnToConfig}
          />
        )}

        {/* Screen 6: Round Summary */}
        {appState === 'round_summary' && currentQuiz && roundSummaryData && (
          <RoundSummary
            quizTitle={currentQuiz.title}
            summary={roundSummaryData}
            onContinueNextRound={handleContinueNextRound}
            onViewFinalResults={handleShowFinalResults}
          />
        )}

        {/* Screen 7: Final Results & Review */}
        {appState === 'completed' && finalResultsData && (
          <FinalResults
            results={finalResultsData}
            onRetryMissed={handleRetryMissed}
            onRestartQuiz={handleRestartQuiz}
            onReturnHome={() => setAppState('home')}
            isRetrying={isRetryingMissed}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 mt-12 text-center text-xs text-slate-500">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>QuizCraft AI · Powered by Google Gemini Assessment Architecture</span>
          <span className="text-slate-400">Strict Pedagogical Feedback · Deterministic Scoring</span>
        </div>
      </footer>
    </div>
  );
}

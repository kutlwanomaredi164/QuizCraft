import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  Quiz,
  Question,
  QuizAttempt,
  AnswerRecord,
  PlayerQuestion,
  AnswerSubmissionResult,
  RoundSummaryData,
  QuizResultsData,
  RoundBreakdown,
  MissedQuestionDetail,
} from '../src/types/quiz.ts';
import { generateNextEndlessQuestion } from './geminiService.ts';

// In-memory server-authoritative store backed by disk snapshot in temp dir
const STORE_PATH = path.join(os.tmpdir(), 'quizcraft-store.json');
const quizzes = new Map<string, Quiz>();
const attempts = new Map<string, QuizAttempt>();

function loadStore() {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.quizzes)) {
        for (const q of parsed.quizzes) {
          if (q?.id) quizzes.set(q.id, q);
        }
      }
      if (Array.isArray(parsed.attempts)) {
        for (const a of parsed.attempts) {
          if (a?.id) attempts.set(a.id, a);
        }
      }
    }
  } catch (err) {
    console.warn('Could not load persisted quiz store:', err);
  }
}

function persistStore() {
  try {
    const payload = {
      quizzes: Array.from(quizzes.values()).slice(-50),
      attempts: Array.from(attempts.values()).slice(-100),
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(payload), 'utf-8');
  } catch (err) {
    console.warn('Could not persist quiz store:', err);
  }
}

loadStore();

export function saveQuiz(quiz: Quiz): Quiz {
  // Recalculate round count strictly
  const total = Array.isArray(quiz.questions) ? quiz.questions.length : 0;
  const perRound = Math.max(1, quiz.questionsPerRound || 4);
  quiz.questionsPerRound = perRound;
  quiz.totalQuestions = total;
  quiz.roundCount = Math.ceil(total / perRound);
  quizzes.set(quiz.id, quiz);
  persistStore();
  return quiz;
}

export function getQuiz(id: string): Quiz | undefined {
  return quizzes.get(id);
}

export function updateQuizQuestions(
  id: string,
  updatedQuestions: Question[],
  fallbackQuiz?: Quiz
): Quiz {
  let quiz = quizzes.get(id);
  if (!quiz && fallbackQuiz && Array.isArray(fallbackQuiz.questions)) {
    quiz = saveQuiz({ ...fallbackQuiz, id });
  }
  if (!quiz) {
    throw new Error('Quiz not found');
  }

  // Validate every question
  for (const q of updatedQuestions) {
    if (!q.questionText || !q.questionText.trim()) {
      throw new Error('Every question must have non-empty question text.');
    }
    if (!Array.isArray(q.options) || q.options.length !== 4) {
      throw new Error(`Question "${q.questionText.slice(0, 20)}..." must have exactly 4 answer options.`);
    }
    const hasValidCorrect = q.options.some((opt) => opt.id === q.correctOptionId);
    if (!hasValidCorrect) {
      throw new Error(`Question "${q.questionText.slice(0, 20)}..." has an invalid correct answer selection.`);
    }
    q.validationStatus = 'valid';
  }

  quiz.questions = updatedQuestions;
  quiz.totalQuestions = updatedQuestions.length;
  quiz.roundCount = Math.ceil(updatedQuestions.length / Math.max(1, quiz.questionsPerRound));
  quizzes.set(id, quiz);
  persistStore();
  return quiz;
}

export function createAttempt(
  quizId: string,
  options?: { isRetry?: boolean; parentAttemptId?: string; subsetQuestionIds?: string[] }
): { attempt: QuizAttempt; firstQuestion: PlayerQuestion; totalQuestions: number; totalRounds: number } {
  const quiz = quizzes.get(quizId);
  if (!quiz) {
    throw new Error('Quiz not found');
  }

  let questionIds: string[] = [];
  if (options?.subsetQuestionIds && options.subsetQuestionIds.length > 0) {
    questionIds = [...options.subsetQuestionIds];
  } else {
    questionIds = quiz.questions.map((q) => q.id);
  }

  if (questionIds.length === 0) {
    throw new Error('No questions available for this quiz attempt.');
  }

  // Optional shuffle
  if (quiz.shuffleQuestions && !options?.isRetry) {
    questionIds = [...questionIds].sort(() => Math.random() - 0.5);
  }

  const attemptId = `att_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  const attempt: QuizAttempt = {
    id: attemptId,
    quizId,
    currentRound: 1,
    currentQuestionIndex: 0,
    questionOrder: questionIds,
    answers: {},
    correctCount: 0,
    answeredCount: 0,
    status: 'in_progress',
    startedAt: new Date().toISOString(),
    isRetry: !!options?.isRetry,
    isEndless: quiz.mode === 'enforce' || quiz.isEndless,
    parentAttemptId: options?.parentAttemptId,
  };

  attempts.set(attemptId, attempt);
  persistStore();

  const firstQuestion = getPlayerQuestion(attempt);
  const totalRounds = Math.ceil(questionIds.length / quiz.questionsPerRound);

  return {
    attempt,
    firstQuestion,
    totalQuestions: questionIds.length,
    totalRounds,
  };
}

export function restoreAttemptState(
  quizId: string,
  attemptId: string,
  quiz: Quiz,
  sessionState: {
    currentQuestionIndex?: number;
    currentRound?: number;
    cumulativeScore?: number;
    currentQuestionId?: string;
    isRetry?: boolean;
    isEndless?: boolean;
    masteredConcepts?: string[];
  }
): { quiz: Quiz; attempt: QuizAttempt } {
  let existingQuiz = quizzes.get(quizId);
  if (!existingQuiz) {
    existingQuiz = saveQuiz({ ...quiz, id: quizId });
  }

  let existingAttempt = attempts.get(attemptId);
  if (!existingAttempt) {
    const questionOrder = existingQuiz.questions.map((q) => q.id);
    if (sessionState.currentQuestionId && !questionOrder.includes(sessionState.currentQuestionId)) {
      questionOrder.unshift(sessionState.currentQuestionId);
    }
    const idxFromId = sessionState.currentQuestionId
      ? questionOrder.indexOf(sessionState.currentQuestionId)
      : -1;
    const safeIdx =
      idxFromId >= 0
        ? idxFromId
        : Math.max(0, Math.min(questionOrder.length - 1, sessionState.currentQuestionIndex || 0));

    existingAttempt = {
      id: attemptId,
      quizId,
      currentRound: sessionState.currentRound || 1,
      currentQuestionIndex: safeIdx,
      questionOrder,
      answers: {},
      correctCount: sessionState.cumulativeScore || 0,
      answeredCount: safeIdx,
      status: 'in_progress',
      startedAt: new Date().toISOString(),
      isRetry: !!sessionState.isRetry,
      isEndless: existingQuiz.mode === 'enforce' || existingQuiz.isEndless || !!sessionState.isEndless,
      masteredConcepts: sessionState.masteredConcepts || [],
    };
    attempts.set(attemptId, existingAttempt);
    persistStore();
  }

  return { quiz: existingQuiz, attempt: existingAttempt };
}

export function getAttempt(attemptId: string): QuizAttempt | undefined {
  return attempts.get(attemptId);
}

export function getPlayerQuestion(attempt: QuizAttempt): PlayerQuestion {
  const quiz = quizzes.get(attempt.quizId);
  if (!quiz) throw new Error('Quiz not found');

  const questionId = attempt.questionOrder[attempt.currentQuestionIndex];
  const authoritativeQ = quiz.questions.find((q) => q.id === questionId);
  if (!authoritativeQ) throw new Error(`Question ${questionId} not found in quiz.`);

  const perRound = Math.max(1, quiz.questionsPerRound);
  const currentRound = Math.floor(attempt.currentQuestionIndex / perRound) + 1;
  const questionIndexInRound = (attempt.currentQuestionIndex % perRound) + 1;

  const roundStartIdx = (currentRound - 1) * perRound;
  const roundEndIdx = Math.min(attempt.questionOrder.length, roundStartIdx + perRound);
  const totalInRound = roundEndIdx - roundStartIdx;

  let options = authoritativeQ.options;
  if (quiz.shuffleOptions) {
    // Deterministic or safe shuffle
    options = [...options].sort((a, b) => a.text.localeCompare(b.text));
  }

  // Notice: omit correctOptionId and explanation to keep answer key authoritative and secret!
  return {
    id: authoritativeQ.id,
    quizId: authoritativeQ.quizId,
    questionText: authoritativeQ.questionText,
    options: options.map((o) => ({ id: o.id, text: o.text })),
    roundNumber: currentRound,
    questionNumber: attempt.currentQuestionIndex + 1,
    totalQuestions: attempt.questionOrder.length,
    questionIndexInRound,
    totalInRound,
    mode: quiz.mode,
    isEndless: quiz.mode === 'enforce' || quiz.isEndless,
    distractorMode: quiz.distractorMode || 'source',
    aiInstructions: quiz.aiInstructions,
    targetConcept: quiz.targetConcept,
    availableConcepts: quiz.availableConcepts,
    masteredConcepts: attempt.masteredConcepts || [],
  };
}

export function submitAnswer(
  attemptId: string,
  questionId: string,
  selectedOptionId: string
): AnswerSubmissionResult {
  const attempt = attempts.get(attemptId);
  if (!attempt) throw new Error('Quiz attempt not found');

  const quiz = quizzes.get(attempt.quizId);
  if (!quiz) throw new Error('Quiz not found');

  // Verify the question matches the current or valid question
  const authoritativeQ = quiz.questions.find((q) => q.id === questionId);
  if (!authoritativeQ) throw new Error('Question not found');

  const validOption = authoritativeQ.options.find((o) => o.id === selectedOptionId);
  if (!validOption) throw new Error('Invalid option selected for this question');

  const perRound = Math.max(1, quiz.questionsPerRound);
  const currentRound = Math.floor(attempt.currentQuestionIndex / perRound) + 1;

  const isEnforce = quiz.mode === 'enforce';

  // Idempotent duplicate check: If already answered, return existing result without re-incrementing!
  if (attempt.answers[questionId]) {
    const existing = attempt.answers[questionId];
    const isCorrect = existing.isCorrect;

    // Calculate current round stats
    const roundStartIdx = (currentRound - 1) * perRound;
    const roundEndIdx = Math.min(attempt.questionOrder.length, roundStartIdx + perRound);
    const roundQIds = attempt.questionOrder.slice(roundStartIdx, roundEndIdx);

    const roundAnswers = roundQIds.map((qid) => attempt.answers[qid]).filter(Boolean);
    const roundScore = roundAnswers.filter((a) => a.isCorrect).length;
    const isRoundOver = isEnforce ? false : attempt.currentQuestionIndex === roundEndIdx - 1;
    const isQuizOver = isEnforce ? false : attempt.currentQuestionIndex === attempt.questionOrder.length - 1;

    return {
      attemptId,
      questionId,
      selectedOptionId: existing.selectedOptionId,
      correctOptionId: authoritativeQ.correctOptionId,
      isCorrect,
      explanation: authoritativeQ.explanation,
      incorrectOptionExplanations: authoritativeQ.incorrectOptionExplanations,
      cumulativeScore: attempt.correctCount,
      cumulativeAnswered: attempt.answeredCount,
      roundScore,
      roundAnswered: roundAnswers.length,
      isRoundOver,
      isQuizOver,
    };
  }

  // Authoritative comparison
  const isCorrect = selectedOptionId === authoritativeQ.correctOptionId;

  const record: AnswerRecord = {
    id: `ans_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    attemptId,
    questionId,
    selectedOptionId,
    isCorrect,
    submittedAt: new Date().toISOString(),
    roundNumber: currentRound,
  };

  attempt.answers[questionId] = record;
  attempt.answeredCount += 1;
  if (isCorrect) {
    attempt.correctCount += 1;
  }

  // Calculate round statistics
  const roundStartIdx = (currentRound - 1) * perRound;
  const roundEndIdx = Math.min(attempt.questionOrder.length, roundStartIdx + perRound);
  const roundQIds = attempt.questionOrder.slice(roundStartIdx, roundEndIdx);

  const roundAnswers = roundQIds.map((qid) => attempt.answers[qid]).filter(Boolean);
  const roundScore = roundAnswers.filter((a) => a.isCorrect).length;
  const isRoundOver = isEnforce ? false : attempt.currentQuestionIndex === roundEndIdx - 1;
  const isQuizOver = isEnforce ? false : attempt.currentQuestionIndex === attempt.questionOrder.length - 1;

  attempts.set(attemptId, attempt);
  persistStore();

  return {
    attemptId,
    questionId,
    selectedOptionId,
    correctOptionId: authoritativeQ.correctOptionId,
    isCorrect,
    explanation: authoritativeQ.explanation,
    incorrectOptionExplanations: authoritativeQ.incorrectOptionExplanations,
    cumulativeScore: attempt.correctCount,
    cumulativeAnswered: attempt.answeredCount,
    roundScore,
    roundAnswered: roundAnswers.length,
    isRoundOver,
    isQuizOver,
  };
}

export async function advanceAttempt(attemptId: string): Promise<{
  state: 'in_progress' | 'round_summary' | 'completed';
  nextQuestion?: PlayerQuestion;
  roundSummary?: RoundSummaryData;
}> {
  const attempt = attempts.get(attemptId);
  if (!attempt) throw new Error('Quiz attempt not found');

  const quiz = quizzes.get(attempt.quizId);
  if (!quiz) throw new Error('Quiz not found');

  // ENFORCE MODE: Endless Repeatless Drill!
  // Never pauses for round summaries, and never terminates on its own until the user presses "I now get it".
  if (quiz.mode === 'enforce') {
    // If the attempt is at or near the end of the loaded questions queue, generate the next repeatless question!
    if (attempt.currentQuestionIndex >= attempt.questionOrder.length - 1) {
      try {
        const prevQuestionTexts = attempt.questionOrder
          .map((qid) => quiz.questions.find((q) => q.id === qid)?.questionText)
          .filter(Boolean) as string[];

        const newQ = await generateNextEndlessQuestion(
          quiz.studyMaterialText || '',
          quiz.targetConcept || 'Core Concept',
          prevQuestionTexts,
          quiz.difficulty,
          quiz.aiInstructions,
          quiz.id,
          quiz.distractorMode
        );

        quiz.questions.push(newQ);
        quiz.totalQuestions = quiz.questions.length;
        attempt.questionOrder.push(newQ.id);
        quizzes.set(quiz.id, quiz);
      } catch (err) {
        console.warn('Error dynamically generating next endless question:', err);
      }
    }

    // Move to next question
    attempt.currentQuestionIndex += 1;
    attempt.status = 'in_progress';
    attempts.set(attemptId, attempt);
    persistStore();

    return {
      state: 'in_progress',
      nextQuestion: getPlayerQuestion(attempt),
    };
  }

  const perRound = Math.max(1, quiz.questionsPerRound);
  const totalQuestions = attempt.questionOrder.length;
  const totalRounds = Math.ceil(totalQuestions / perRound);
  const currentRound = Math.floor(attempt.currentQuestionIndex / perRound) + 1;

  const roundStartIdx = (currentRound - 1) * perRound;
  const roundEndIdx = Math.min(totalQuestions, roundStartIdx + perRound);
  const isLastQuestionOfRound = attempt.currentQuestionIndex === roundEndIdx - 1;

  if (isLastQuestionOfRound) {
    // Compute round summary
    const roundQIds = attempt.questionOrder.slice(roundStartIdx, roundEndIdx);
    const roundAnswers = roundQIds.map((qid) => attempt.answers[qid]).filter(Boolean);
    const roundScore = roundAnswers.filter((a) => a.isCorrect).length;
    const roundQuestions = roundQIds.length;
    const roundAccuracy = roundQuestions > 0 ? (roundScore / roundQuestions) * 100 : 0;

    const cumulativeAccuracy =
      attempt.answeredCount > 0 ? (attempt.correctCount / attempt.answeredCount) * 100 : 0;

    const isFinalRound = currentRound === totalRounds;

    // Check if this was the last question of the entire quiz
    if (attempt.currentQuestionIndex >= totalQuestions - 1) {
      attempt.status = 'completed';
      attempt.completedAt = new Date().toISOString();
      attempts.set(attemptId, attempt);
      persistStore();

      return {
        state: 'round_summary',
        roundSummary: {
          roundNumber: currentRound,
          totalRounds,
          roundScore,
          roundQuestions,
          roundAccuracy: Math.round(roundAccuracy * 10) / 10,
          cumulativeScore: attempt.correctCount,
          cumulativeAnswered: attempt.answeredCount,
          cumulativeAccuracy: Math.round(cumulativeAccuracy * 10) / 10,
          isFinalRound: true,
        },
      };
    }

    // Move index to start of next round
    attempt.currentQuestionIndex += 1;
    attempt.currentRound = currentRound + 1;
    attempt.status = 'round_summary';
    attempts.set(attemptId, attempt);
    persistStore();

    return {
      state: 'round_summary',
      roundSummary: {
        roundNumber: currentRound,
        totalRounds,
        roundScore,
        roundQuestions,
        roundAccuracy: Math.round(roundAccuracy * 10) / 10,
        cumulativeScore: attempt.correctCount,
        cumulativeAnswered: attempt.answeredCount,
        cumulativeAccuracy: Math.round(cumulativeAccuracy * 10) / 10,
        isFinalRound: false,
      },
    };
  }

  // Not end of round, move to next question in same round
  attempt.currentQuestionIndex += 1;
  attempt.status = 'in_progress';
  attempts.set(attemptId, attempt);
  persistStore();

  const nextQ = getPlayerQuestion(attempt);
  return {
    state: 'in_progress',
    nextQuestion: nextQ,
  };
}

export function startNextRound(attemptId: string): PlayerQuestion {
  const attempt = attempts.get(attemptId);
  if (!attempt) throw new Error('Attempt not found');

  attempt.status = 'in_progress';
  attempts.set(attemptId, attempt);
  persistStore();

  return getPlayerQuestion(attempt);
}

export function getQuizResults(attemptId: string): QuizResultsData {
  const attempt = attempts.get(attemptId);
  if (!attempt) throw new Error('Quiz attempt not found');

  const quiz = quizzes.get(attempt.quizId);
  if (!quiz) throw new Error('Quiz not found');

  const totalQuestions = attempt.questionOrder.length;
  const answeredQuestions = attempt.answeredCount;
  const correctAnswers = attempt.correctCount;
  const incorrectAnswers = answeredQuestions - correctAnswers;
  const finalScore = correctAnswers;

  const finalPercentage =
    answeredQuestions > 0 ? Math.round((correctAnswers / answeredQuestions) * 1000) / 10 : 0;

  const perRound = Math.max(1, quiz.questionsPerRound);
  const totalRounds = Math.ceil(totalQuestions / perRound);
  const rounds: RoundBreakdown[] = [];

  for (let r = 1; r <= totalRounds; r++) {
    const startIdx = (r - 1) * perRound;
    const endIdx = Math.min(totalQuestions, startIdx + perRound);
    const roundQIds = attempt.questionOrder.slice(startIdx, endIdx);

    const roundAnswers = roundQIds.map((qid) => attempt.answers[qid]).filter(Boolean);
    const roundCorrect = roundAnswers.filter((a) => a.isCorrect).length;
    const roundTotal = roundQIds.length;
    const percentage = roundTotal > 0 ? Math.round((roundCorrect / roundTotal) * 1000) / 10 : 0;

    rounds.push({
      roundNumber: r,
      correctCount: roundCorrect,
      totalCount: roundTotal,
      percentage,
    });
  }

  // Extract all missed questions
  const missedQuestions: MissedQuestionDetail[] = [];
  attempt.questionOrder.forEach((qid, idx) => {
    const ans = attempt.answers[qid];
    if (ans && !ans.isCorrect) {
      const q = quiz.questions.find((x) => x.id === qid);
      if (q) {
        missedQuestions.push({
          questionId: qid,
          questionText: q.questionText,
          options: q.options,
          selectedOptionId: ans.selectedOptionId,
          correctOptionId: q.correctOptionId,
          explanation: q.explanation,
          roundNumber: Math.floor(idx / perRound) + 1,
        });
      }
    }
  });

  // Performance summary prose
  let performanceSummary = '';
  if (finalPercentage >= 90) {
    performanceSummary = 'Exceptional mastery! You demonstrated commanding fluency across all tested learning objectives.';
  } else if (finalPercentage >= 75) {
    performanceSummary = 'Solid grasp of core curriculum. A targeted review of the missed items will solidify retention.';
  } else if (finalPercentage >= 50) {
    performanceSummary = 'Moderate comprehension. Key fundamentals are present, but reviewing explanations on missed concepts is recommended.';
  } else {
    performanceSummary = 'Foundational review needed. Consider re-reading the study material and retrying the quiz.';
  }

  return {
    attemptId,
    quizId: quiz.id,
    quizTitle: quiz.title,
    totalQuestions,
    answeredQuestions,
    correctAnswers,
    incorrectAnswers,
    finalScore,
    finalPercentage,
    rounds,
    performanceSummary,
    missedQuestions,
    startedAt: attempt.startedAt,
    completedAt: attempt.completedAt || new Date().toISOString(),
    isRetry: attempt.isRetry,
    mode: quiz.mode,
    targetConcept: quiz.targetConcept,
    isConceptMastered: (attempt as any).isConceptMastered,
    masteredConcepts: attempt.masteredConcepts || [],
  };
}

export function completeAttemptAsMastered(attemptId: string): QuizResultsData {
  const attempt = attempts.get(attemptId);
  if (!attempt) throw new Error('Attempt not found');
  const quiz = quizzes.get(attempt.quizId);
  attempt.status = 'completed';
  attempt.completedAt = new Date().toISOString();
  (attempt as any).isConceptMastered = true;
  if (quiz?.targetConcept) {
    const mastered = attempt.masteredConcepts || [];
    if (!mastered.includes(quiz.targetConcept)) {
      attempt.masteredConcepts = [...mastered, quiz.targetConcept];
    }
  }
  attempts.set(attemptId, attempt);
  persistStore();
  return getQuizResults(attemptId);
}

export function switchAttemptConcept(
  quizId: string,
  attemptId: string,
  newConcept: string,
  newQuestions: Question[]
): { attempt: QuizAttempt; firstQuestion: PlayerQuestion; totalQuestions: number; totalRounds: number } {
  const quiz = quizzes.get(quizId);
  if (!quiz) throw new Error('Quiz not found');
  const attempt = attempts.get(attemptId);
  if (!attempt) throw new Error('Attempt not found');

  quiz.targetConcept = newConcept;
  quiz.questions = newQuestions;
  quiz.totalQuestions = newQuestions.length;
  quiz.roundCount = Math.ceil(newQuestions.length / Math.max(1, quiz.questionsPerRound));
  quizzes.set(quizId, quiz);

  attempt.currentQuestionIndex = 0;
  attempt.currentRound = 1;
  attempt.status = 'in_progress';
  attempt.questionOrder = newQuestions.map((q) => q.id);
  attempts.set(attemptId, attempt);
  persistStore();

  const firstQuestion = getPlayerQuestion(attempt);
  return {
    attempt,
    firstQuestion,
    totalQuestions: newQuestions.length,
    totalRounds: quiz.roundCount,
  };
}

export function retryMissedQuestions(
  attemptId: string,
  fallback?: { quiz?: Quiz; missedQuestionIds?: string[] }
): {
  newAttempt: QuizAttempt;
  firstQuestion: PlayerQuestion;
  totalQuestions: number;
  totalRounds: number;
} {
  const oldAttempt = attempts.get(attemptId);
  let quiz = oldAttempt ? quizzes.get(oldAttempt.quizId) : undefined;

  if (!quiz && fallback?.quiz && Array.isArray(fallback.quiz.questions)) {
    quiz = saveQuiz(fallback.quiz);
  }

  let missedQIds: string[] = [];
  if (oldAttempt && quiz) {
    for (const qid of oldAttempt.questionOrder) {
      const ans = oldAttempt.answers[qid];
      if (ans && !ans.isCorrect) {
        missedQIds.push(qid);
      }
    }
  } else if (fallback?.missedQuestionIds && fallback.missedQuestionIds.length > 0 && quiz) {
    const validIds = new Set(quiz.questions.map((q) => q.id));
    missedQIds = fallback.missedQuestionIds.filter((id) => validIds.has(id));
  } else if (!oldAttempt) {
    throw new Error('Previous attempt not found');
  }

  if (!quiz) throw new Error('Quiz not found');

  if (missedQIds.length === 0) {
    throw new Error('All questions were answered correctly in the previous attempt! No missed questions to retry.');
  }

  const result = createAttempt(quiz.id, {
    isRetry: true,
    parentAttemptId: attemptId,
    subsetQuestionIds: missedQIds,
  });

  return {
    newAttempt: result.attempt,
    firstQuestion: result.firstQuestion,
    totalQuestions: result.totalQuestions,
    totalRounds: result.totalRounds,
  };
}

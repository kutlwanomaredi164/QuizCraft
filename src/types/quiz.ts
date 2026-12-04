/**
 * Core domain types for QuizCraft AI
 */

export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'mixed';
export type QuizMode = 'standard' | 'enforce';

export type AppState =
  | 'home'
  | 'material'
  | 'config'
  | 'generating'
  | 'review'
  | 'in_progress'
  | 'feedback'
  | 'round_summary'
  | 'completed'
  | 'error';

export interface QuestionOption {
  id: string;
  text: string;
}

export type DistractorMode = 'source' | 'ai';

export interface Question {
  id: string;
  quizId: string;
  sourceItemId?: string;
  questionText: string;
  options: QuestionOption[];
  correctOptionId: string;
  explanation: string;
  incorrectOptionExplanations?: Record<string, string>;
  validationStatus: 'valid' | 'warning' | 'invalid';
  validationMessage?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  distractorMode?: DistractorMode;
}

export interface PlayerQuestion {
  id: string;
  quizId: string;
  questionText: string;
  options: QuestionOption[];
  roundNumber: number;
  questionNumber: number;
  totalQuestions: number;
  questionIndexInRound: number;
  totalInRound: number;
  mode?: QuizMode;
  isEndless?: boolean;
  distractorMode?: DistractorMode;
  aiInstructions?: string;
  targetConcept?: string;
  availableConcepts?: string[];
  masteredConcepts?: string[];
}

export interface AnswerSubmissionResult {
  attemptId: string;
  questionId: string;
  selectedOptionId: string;
  correctOptionId: string;
  isCorrect: boolean;
  explanation: string;
  incorrectOptionExplanations?: Record<string, string>;
  cumulativeScore: number;
  cumulativeAnswered: number;
  roundScore: number;
  roundAnswered: number;
  isRoundOver: boolean;
  isQuizOver: boolean;
}

export interface RoundSummaryData {
  roundNumber: number;
  totalRounds: number;
  roundScore: number;
  roundQuestions: number;
  roundAccuracy: number;
  cumulativeScore: number;
  cumulativeAnswered: number;
  cumulativeAccuracy: number;
  isFinalRound: boolean;
}

export interface MissedQuestionDetail {
  questionId: string;
  questionText: string;
  options: QuestionOption[];
  selectedOptionId: string;
  correctOptionId: string;
  explanation: string;
  roundNumber: number;
}

export interface RoundBreakdown {
  roundNumber: number;
  correctCount: number;
  totalCount: number;
  percentage: number;
}

export interface QuizResultsData {
  attemptId: string;
  quizId: string;
  quizTitle: string;
  totalQuestions: number;
  answeredQuestions: number;
  correctAnswers: number;
  incorrectAnswers: number;
  finalScore: number;
  finalPercentage: number;
  rounds: RoundBreakdown[];
  performanceSummary: string;
  missedQuestions: MissedQuestionDetail[];
  startedAt: string;
  completedAt: string;
  isRetry?: boolean;
  mode?: QuizMode;
  targetConcept?: string;
  isConceptMastered?: boolean;
  masteredConcepts?: string[];
}

export interface StudyMaterial {
  id: string;
  title: string;
  inputType: 'paste' | 'upload';
  fileName?: string;
  fileSize?: number;
  fileType?: string;
  rawText: string;
  extractedText: string;
  sourceItems: string[];
  createdAt: string;
}

export interface QuizConfig {
  title: string;
  totalQuestions: number;
  questionsPerRound: number;
  difficulty: DifficultyLevel;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  distractorMode?: DistractorMode;
  aiInstructions?: string;
  mode?: QuizMode;
  isEndless?: boolean;
  targetConcept?: string;
  availableConcepts?: string[];
}

export interface Quiz {
  id: string;
  title: string;
  materialIds: string[];
  totalQuestions: number;
  questionsPerRound: number;
  roundCount: number;
  difficulty: DifficultyLevel;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  distractorMode?: DistractorMode;
  questions: Question[];
  status: 'draft' | 'ready' | 'archived';
  isDemoMode?: boolean;
  mode?: QuizMode;
  isEndless?: boolean;
  aiInstructions?: string;
  targetConcept?: string;
  availableConcepts?: string[];
  studyMaterialText?: string;
  createdAt: string;
}

export interface AnswerRecord {
  id: string;
  attemptId: string;
  questionId: string;
  selectedOptionId: string;
  isCorrect: boolean;
  submittedAt: string;
  roundNumber: number;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  currentRound: number;
  currentQuestionIndex: number;
  questionOrder: string[];
  answers: Record<string, AnswerRecord>;
  correctCount: number;
  answeredCount: number;
  status: 'in_progress' | 'round_summary' | 'completed' | 'abandoned';
  startedAt: string;
  completedAt?: string;
  isRetry?: boolean;
  isEndless?: boolean;
  parentAttemptId?: string;
  masteredConcepts?: string[];
}

export interface DefinitionItem {
  term: string;
  definition: string;
  triggers?: string[];
}

export interface AnalysisResult {
  concepts: string[];
  definitions: DefinitionItem[];
  facts: string[];
  explicitQuestions: { question: string; answer: string }[];
  conflicts: string[];
  estimatedQuestionsCapacity: number;
  summary: string;
  underlinedPairs?: { concept: string; answer: string }[];
}

export interface GenerationRequest {
  material: {
    title: string;
    text: string;
    inputType: 'paste' | 'upload';
  };
  config: QuizConfig;
}

export interface GenerationResponse {
  quiz: Quiz;
  warnings?: string[];
  isDemoMode?: boolean;
}

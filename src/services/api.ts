/**
 * Frontend API client communicating with backend server routes
 */

import {
  Quiz,
  Question,
  QuizConfig,
  AnalysisResult,
  PlayerQuestion,
  AnswerSubmissionResult,
  RoundSummaryData,
  QuizResultsData,
} from '../types/quiz.js';

export interface ExtractResponse {
  title: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  text: string;
  sourceItems: string[];
  wordCount: number;
  characterCount: number;
}

export interface GenerationApiResponse {
  quiz: Quiz;
  warnings?: string[];
  isDemoMode?: boolean;
}

export interface StartAttemptResponse {
  attempt: {
    id: string;
    quizId: string;
    currentRound: number;
    currentQuestionIndex: number;
    correctCount: number;
    answeredCount: number;
    startedAt: string;
    isRetry?: boolean;
  };
  firstQuestion: PlayerQuestion;
  totalQuestions: number;
  totalRounds: number;
}

export interface AdvanceResponse {
  state: 'in_progress' | 'round_summary' | 'completed';
  nextQuestion?: PlayerQuestion;
  roundSummary?: RoundSummaryData;
}

export const apiService = {
  async getStatus(): Promise<{ aiConfigured: boolean; model: string }> {
    const res = await fetch('/api/status');
    if (!res.ok) throw new Error('Failed to fetch server status');
    return res.json();
  },

  async extractDocument(file: File): Promise<ExtractResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch('/api/extract', {
      method: 'POST',
      body: formData,
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to extract text from document');
    }
    return data;
  },

  async analyseMaterial(text: string): Promise<AnalysisResult> {
    const res = await fetch('/api/analyse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to analyze material');
    }
    return data;
  },

  async generateQuiz(
    material: { title: string; text: string; inputType: 'paste' | 'upload' },
    config: QuizConfig
  ): Promise<GenerationApiResponse> {
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ material, config }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to generate quiz questions');
    }
    return data;
  },

  async updateQuestions(quizId: string, questions: Question[], quiz?: Quiz): Promise<Quiz> {
    const res = await fetch(`/api/quiz/${quizId}/questions`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questions, quiz }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to update questions');
    }
    return data;
  },

  async startAttempt(quizId: string, quiz?: Quiz): Promise<StartAttemptResponse> {
    const res = await fetch(`/api/quiz/${quizId}/attempt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(quiz ? { quiz } : {}),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to start quiz attempt');
    }
    return data;
  },

  async restoreAttempt(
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
  ): Promise<{ ok: boolean; quizId: string; attemptId: string }> {
    const res = await fetch(`/api/quiz/${quizId}/attempt/${attemptId}/restore`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quiz, sessionState }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to restore quiz session');
    }
    return data;
  },

  async submitAnswer(
    quizId: string,
    attemptId: string,
    questionId: string,
    selectedOptionId: string
  ): Promise<AnswerSubmissionResult> {
    const res = await fetch(`/api/quiz/${quizId}/attempt/${attemptId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questionId, selectedOptionId }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to submit answer');
    }
    return data;
  },

  async advanceAttempt(quizId: string, attemptId: string): Promise<AdvanceResponse> {
    const res = await fetch(`/api/quiz/${quizId}/attempt/${attemptId}/advance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to advance to next question');
    }
    return data;
  },

  async startNextRound(quizId: string, attemptId: string): Promise<{ nextQuestion: PlayerQuestion }> {
    const res = await fetch(`/api/quiz/${quizId}/attempt/${attemptId}/start-round`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to start next round');
    }
    return data;
  },

  async getResults(quizId: string, attemptId: string): Promise<QuizResultsData> {
    const res = await fetch(`/api/quiz/${quizId}/attempt/${attemptId}/results`);
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to fetch quiz results');
    }
    return data;
  },

  async retryMissed(
    quizId: string,
    attemptId: string,
    quiz?: Quiz,
    missedQuestionIds?: string[]
  ): Promise<{
    newAttempt: { id: string; quizId: string; isRetry: boolean };
    firstQuestion: PlayerQuestion;
    totalQuestions: number;
    totalRounds: number;
  }> {
    const res = await fetch(`/api/quiz/${quizId}/attempt/${attemptId}/retry-missed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quiz, missedQuestionIds }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to retry missed questions');
    }
    return data;
  },

  async masterConcept(quizId: string, attemptId: string): Promise<QuizResultsData> {
    const res = await fetch(`/api/quiz/${quizId}/attempt/${attemptId}/master-concept`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to conclude concept mastery');
    }
    return data;
  },

  async switchConcept(
    quizId: string,
    attemptId: string,
    newConcept: string,
    materialText?: string
  ): Promise<{
    attempt: any;
    firstQuestion: PlayerQuestion;
    totalQuestions: number;
    totalRounds: number;
    targetConcept: string;
  }> {
    const res = await fetch(`/api/quiz/${quizId}/attempt/${attemptId}/switch-concept`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newConcept, materialText }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to switch focal concept');
    }
    return data;
  },
};

/**
 * Abstract storage layer for QuizCraft AI
 * Persists active sessions, saved quizzes, and quiz results
 */

import { Quiz, QuizResultsData, PlayerQuestion, AnswerSubmissionResult } from '../types/quiz.js';

export interface ActiveSession {
  quizId: string;
  attemptId: string;
  quizTitle: string;
  appState: 'in_progress' | 'feedback' | 'round_summary';
  currentRound: number;
  totalRounds: number;
  currentQuestionIndex: number;
  totalQuestions: number;
  currentQuestion: PlayerQuestion;
  currentFeedback?: AnswerSubmissionResult;
  selectedOptionId?: string;
  cumulativeScore: number;
  lastUpdated: string;
  isRetry?: boolean;
  isEndless?: boolean;
  aiInstructions?: string;
  mode?: 'standard' | 'enforce';
  targetConcept?: string;
  availableConcepts?: string[];
  masteredConcepts?: string[];
}

const STORAGE_KEYS = {
  ACTIVE_SESSION: 'quizcraft_active_session',
  SAVED_QUIZZES: 'quizcraft_saved_quizzes',
  QUIZ_RESULTS: 'quizcraft_quiz_results',
};

export const storageService = {
  saveActiveSession(session: ActiveSession): boolean {
    try {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_SESSION, JSON.stringify(session));
      return true;
    } catch (e) {
      console.warn('Failed to save active session to storage:', e);
      return false;
    }
  },

  getActiveSession(): ActiveSession | null {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ACTIVE_SESSION);
      if (!data) return null;
      return JSON.parse(data) as ActiveSession;
    } catch (e) {
      console.warn('Failed to parse active session from storage:', e);
      return null;
    }
  },

  clearActiveSession(): boolean {
    try {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_SESSION);
      return true;
    } catch (e) {
      console.warn('Failed to clear active session:', e);
      return false;
    }
  },

  saveQuiz(quiz: Quiz): boolean {
    try {
      const quizzes = this.getSavedQuizzes();
      const existingIdx = quizzes.findIndex((q) => q.id === quiz.id);
      if (existingIdx >= 0) {
        quizzes[existingIdx] = quiz;
      } else {
        quizzes.unshift(quiz);
      }
      localStorage.setItem(STORAGE_KEYS.SAVED_QUIZZES, JSON.stringify(quizzes.slice(0, 30)));
      return true;
    } catch (e) {
      console.warn('Failed to save quiz to local storage:', e);
      return false;
    }
  },

  getSavedQuizzes(): Quiz[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SAVED_QUIZZES);
      if (!data) return [];
      return JSON.parse(data) as Quiz[];
    } catch (e) {
      console.warn('Failed to parse saved quizzes:', e);
      return [];
    }
  },

  deleteSavedQuiz(quizId: string): boolean {
    try {
      const quizzes = this.getSavedQuizzes().filter((q) => q.id !== quizId);
      localStorage.setItem(STORAGE_KEYS.SAVED_QUIZZES, JSON.stringify(quizzes));
      return true;
    } catch (e) {
      console.warn('Failed to delete saved quiz:', e);
      return false;
    }
  },

  saveQuizResult(result: QuizResultsData): boolean {
    try {
      const results = this.getQuizResultsList();
      const existingIdx = results.findIndex((r) => r.attemptId === result.attemptId);
      if (existingIdx >= 0) {
        results[existingIdx] = result;
      } else {
        results.unshift(result);
      }
      localStorage.setItem(STORAGE_KEYS.QUIZ_RESULTS, JSON.stringify(results.slice(0, 50)));
      return true;
    } catch (e) {
      console.warn('Failed to save quiz result:', e);
      return false;
    }
  },

  getQuizResultsList(): QuizResultsData[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.QUIZ_RESULTS);
      if (!data) return [];
      return JSON.parse(data) as QuizResultsData[];
    } catch (e) {
      console.warn('Failed to load quiz results history:', e);
      return [];
    }
  },

  deleteQuizResult(attemptId: string): boolean {
    try {
      const results = this.getQuizResultsList().filter((r) => r.attemptId !== attemptId);
      localStorage.setItem(STORAGE_KEYS.QUIZ_RESULTS, JSON.stringify(results));
      return true;
    } catch (e) {
      console.warn('Failed to delete quiz result:', e);
      return false;
    }
  },
};

import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { extractTextFromFile } from './server/documentService.ts';
import { isAIConfigured, analyseMaterial, generateQuizQuestions } from './server/geminiService.ts';
import {
  saveQuiz,
  getQuiz,
  updateQuizQuestions,
  createAttempt,
  restoreAttemptState,
  getAttempt,
  submitAnswer,
  advanceAttempt,
  startNextRound,
  getQuizResults,
  retryMissedQuestions,
  completeAttemptAsMastered,
  switchAttemptConcept,
} from './server/quizEngine.ts';
import type { Quiz, QuizConfig } from './src/types/quiz.ts';
import { extractMainConceptsFromText, cleanConceptList } from './src/utils/conceptUtils.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Multer memory storage with 15MB limit
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 1. Status endpoint
app.get('/api/status', (req, res) => {
  const configured = isAIConfigured();
  res.json({
    aiConfigured: configured,
    model: 'gemini-3.8-flash',
    platform: 'QuizCraft AI Engine',
    timestamp: new Date().toISOString(),
  });
});

// 2. Document extraction endpoint
app.post('/api/extract', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded. Please upload a PDF, DOCX, or TXT file.' });
    }
    const extracted = await extractTextFromFile(req.file);
    res.json(extracted);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to extract text from document.' });
  }
});

// 3. Material analysis endpoint
app.post('/api/analyse', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || typeof text !== 'string' || text.trim().length < 20) {
      return res.status(400).json({ error: 'Text content must be at least 20 characters.' });
    }
    const analysis = await analyseMaterial(text);
    res.json(analysis);
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to analyze material.' });
  }
});

// 4. Generate quiz endpoint
app.post('/api/generate', async (req, res) => {
  try {
    const { material, config } = req.body as {
      material: { title: string; text: string; inputType: 'paste' | 'upload' };
      config: QuizConfig;
    };

    if (!material || !material.text || material.text.trim().length < 20) {
      return res.status(400).json({ error: 'Please provide valid study material with sufficient content.' });
    }

    const quizId = `quiz_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const questionsPerRound = Math.max(1, Math.min(20, Number(config.questionsPerRound) || 5));
    const totalQuestions = Math.max(1, Math.min(50, Number(config.totalQuestions) || 10));

    let availableConcepts = cleanConceptList(config.availableConcepts || [], material.text);
    if (!availableConcepts || availableConcepts.length === 0) {
      availableConcepts = extractMainConceptsFromText(material.text);
    }
    if (availableConcepts.length === 0) {
      availableConcepts = ['Core Concept'];
    }

    const targetConcept =
      config.targetConcept?.trim() ||
      (config.mode === 'enforce' ? availableConcepts[0] : undefined);

    const sanitizedConfig: QuizConfig = {
      title: (config.title || material.title || 'Untitled Quiz').trim(),
      totalQuestions,
      questionsPerRound,
      difficulty: config.difficulty || 'medium',
      distractorMode: config.distractorMode || 'source',
      shuffleQuestions: config.shuffleQuestions ?? true,
      shuffleOptions: config.shuffleOptions ?? true,
      aiInstructions: config.aiInstructions?.trim(),
      mode: config.mode || 'standard',
      targetConcept,
      availableConcepts,
    };

    const { questions, warnings, isDemoMode } = await generateQuizQuestions(
      material.text,
      sanitizedConfig,
      quizId
    );

    if (!questions || questions.length === 0) {
      return res.status(500).json({
        error: 'Failed to generate questions. The supplied material may not contain enough distinct factual statements.',
      });
    }

    const quiz: Quiz = {
      id: quizId,
      title: sanitizedConfig.title,
      materialIds: [material.title || 'Material 1'],
      totalQuestions: questions.length,
      questionsPerRound: sanitizedConfig.questionsPerRound,
      roundCount: Math.ceil(questions.length / sanitizedConfig.questionsPerRound),
      difficulty: sanitizedConfig.difficulty,
      distractorMode: sanitizedConfig.distractorMode,
      shuffleQuestions: sanitizedConfig.shuffleQuestions,
      shuffleOptions: sanitizedConfig.shuffleOptions,
      questions,
      status: 'ready',
      isDemoMode,
      mode: sanitizedConfig.mode,
      isEndless: sanitizedConfig.mode === 'enforce',
      aiInstructions: sanitizedConfig.aiInstructions,
      targetConcept: sanitizedConfig.targetConcept,
      availableConcepts,
      studyMaterialText: material.text,
      createdAt: new Date().toISOString(),
    };

    saveQuiz(quiz);

    res.json({
      quiz,
      warnings,
      isDemoMode,
    });
  } catch (err: any) {
    console.error('Quiz generation error:', err);
    res.status(500).json({ error: err?.message || 'Quiz generation failed.' });
  }
});

// 5. Update quiz questions (from review screen)
app.put('/api/quiz/:quizId/questions', (req, res) => {
  try {
    const { quizId } = req.params;
    const { questions, quiz } = req.body;
    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ error: 'Questions list cannot be empty.' });
    }
    const updated = updateQuizQuestions(quizId, questions, quiz);
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to update questions.' });
  }
});

// 6. Get quiz by ID
app.get('/api/quiz/:quizId', (req, res) => {
  const quiz = getQuiz(req.params.quizId);
  if (!quiz) return res.status(404).json({ error: 'Quiz not found' });
  res.json(quiz);
});

// 7. Create attempt (starts the quiz; rehydrates saved quiz if server memory was cleared)
app.post('/api/quiz/:quizId/attempt', (req, res) => {
  try {
    const { quizId } = req.params;
    const clientQuiz = req.body?.quiz as Quiz | undefined;
    if (!getQuiz(quizId) && clientQuiz && Array.isArray(clientQuiz.questions) && clientQuiz.questions.length > 0) {
      saveQuiz({ ...clientQuiz, id: quizId });
    }
    const result = createAttempt(quizId);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to start quiz attempt.' });
  }
});

// 7b. Restore interrupted session attempt on backend
app.post('/api/quiz/:quizId/attempt/:attemptId/restore', (req, res) => {
  try {
    const { quizId, attemptId } = req.params;
    const { quiz, sessionState } = req.body || {};
    if (!quiz || !Array.isArray(quiz.questions) || quiz.questions.length === 0) {
      return res.status(400).json({ error: 'Valid quiz payload is required to restore session.' });
    }
    const restored = restoreAttemptState(quizId, attemptId, quiz, sessionState || {});
    res.json({ ok: true, quizId: restored.quiz.id, attemptId: restored.attempt.id });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to restore quiz session.' });
  }
});

// 8. Submit an answer (Authoritative evaluation & idempotent check)
app.post('/api/quiz/:quizId/attempt/:attemptId/submit', (req, res) => {
  try {
    const { attemptId } = req.params;
    const { questionId, selectedOptionId } = req.body;

    if (!questionId || !selectedOptionId) {
      return res.status(400).json({ error: 'questionId and selectedOptionId are required.' });
    }

    const result = submitAnswer(attemptId, questionId, selectedOptionId);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to submit answer.' });
  }
});

// 9. Advance to next question or round summary
app.post('/api/quiz/:quizId/attempt/:attemptId/advance', async (req, res) => {
  try {
    const { attemptId } = req.params;
    const result = await advanceAttempt(attemptId);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to advance quiz.' });
  }
});

// 10. Start next round
app.post('/api/quiz/:quizId/attempt/:attemptId/start-round', (req, res) => {
  try {
    const { attemptId } = req.params;
    const nextQ = startNextRound(attemptId);
    res.json({ nextQuestion: nextQ });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to start next round.' });
  }
});

// 11. Get attempt results
app.get('/api/quiz/:quizId/attempt/:attemptId/results', (req, res) => {
  try {
    const { attemptId } = req.params;
    const results = getQuizResults(attemptId);
    res.json(results);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to calculate results.' });
  }
});

// 12. Retry missed questions
app.post('/api/quiz/:quizId/attempt/:attemptId/retry-missed', (req, res) => {
  try {
    const { attemptId } = req.params;
    const { quiz, missedQuestionIds } = req.body || {};
    const result = retryMissedQuestions(attemptId, { quiz, missedQuestionIds });
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to retry missed questions.' });
  }
});

// 13. Mark concept as mastered (Enforce mode completion)
app.post('/api/quiz/:quizId/attempt/:attemptId/master-concept', (req, res) => {
  try {
    const { attemptId } = req.params;
    const result = completeAttemptAsMastered(attemptId);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to mark concept as mastered.' });
  }
});

// 14. Switch focal concept in Enforce mode
app.post('/api/quiz/:quizId/attempt/:attemptId/switch-concept', async (req, res) => {
  try {
    const { quizId, attemptId } = req.params;
    const { newConcept, materialText } = req.body;

    if (!newConcept || typeof newConcept !== 'string') {
      return res.status(400).json({ error: 'newConcept is required.' });
    }

    const quiz = getQuiz(quizId);
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });

    const textToUse = materialText || quiz.studyMaterialText || '';
    const config: QuizConfig = {
      title: `${newConcept.trim()} — Concept Mastery Drill`,
      totalQuestions: 4,
      questionsPerRound: 4,
      difficulty: quiz.difficulty || 'medium',
      distractorMode: quiz.distractorMode || 'source',
      shuffleQuestions: quiz.shuffleQuestions ?? true,
      shuffleOptions: quiz.shuffleOptions ?? true,
      mode: 'enforce',
      isEndless: true,
      aiInstructions: quiz.aiInstructions,
      targetConcept: newConcept.trim(),
      availableConcepts: quiz.availableConcepts,
    };

    // Generate new questions for the switched concept
    const { questions } = await generateQuizQuestions(textToUse, config, quiz.id);

    const result = switchAttemptConcept(quiz.id, attemptId, newConcept.trim(), questions);
    res.json({
      ...result,
      targetConcept: newConcept.trim(),
    });
  } catch (err: any) {
    console.error('Error switching concept:', err);
    res.status(500).json({ error: err?.message || 'Failed to switch concept.' });
  }
});

// Setup Vite middleware in dev or static files in production
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`QuizCraft AI server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

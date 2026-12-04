import React, { useState, useRef } from 'react';
import {
  Upload,
  FileText,
  Trash2,
  Sparkles,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  FileCode,
  BookOpen,
  Info,
  X,
} from 'lucide-react';
import { StudyMaterial, AnalysisResult } from '../types/quiz.js';
import { apiService } from '../services/api.js';

interface MaterialInputProps {
  initialTitle?: string;
  initialText?: string;
  mode?: 'standard' | 'enforce';
  onProceedToConfig: (material: StudyMaterial, analysis?: AnalysisResult) => void;
  onBackToDashboard: () => void;
}

export const MaterialInput: React.FC<MaterialInputProps> = ({
  initialTitle = '',
  initialText = '',
  mode = 'standard',
  onProceedToConfig,
  onBackToDashboard,
}) => {
  const [activeTab, setActiveTab] = useState<'paste' | 'upload'>('paste');
  const [title, setTitle] = useState(initialTitle);
  const [text, setText] = useState(initialText);
  const [aiInstructions, setAiInstructions] = useState('');
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // File upload state
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractedInfo, setExtractedInfo] = useState<{
    fileName: string;
    fileSize: number;
    fileType: string;
    wordCount: number;
    characterCount: number;
  } | null>(null);

  // Material analysis state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const characterCount = text.length;

  const handleClearText = () => {
    if (text.trim().length > 30) {
      setShowClearConfirm(true);
    } else {
      setText('');
      setTitle('');
      setAnalysisResult(null);
    }
  };

  const confirmClear = () => {
    setText('');
    setTitle('');
    setUploadedFile(null);
    setExtractedInfo(null);
    setAnalysisResult(null);
    setShowClearConfirm(false);
  };

  const handleFileSelected = async (file: File) => {
    setErrorMessage(null);
    setUploadedFile(file);
    setIsExtracting(true);

    try {
      const extracted = await apiService.extractDocument(file);
      setText(extracted.text);
      if (!title) {
        setTitle(extracted.title);
      }
      setExtractedInfo({
        fileName: extracted.fileName,
        fileSize: extracted.fileSize,
        fileType: extracted.fileType,
        wordCount: extracted.wordCount,
        characterCount: extracted.characterCount,
      });

      // Automatically run analysis on extracted text
      runAnalysis(extracted.text);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to extract text from file.');
      setUploadedFile(null);
      setExtractedInfo(null);
    } finally {
      setIsExtracting(false);
    }
  };

  const runAnalysis = async (contentToAnalyze: string) => {
    if (contentToAnalyze.trim().length < 20) return;
    setIsAnalyzing(true);
    setErrorMessage(null);
    try {
      const result = await apiService.analyseMaterial(contentToAnalyze);
      setAnalysisResult(result);
    } catch (err: any) {
      console.warn('Analysis error:', err);
      // Non-fatal: user can still proceed
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleContinue = async () => {
    if (!text.trim() || text.trim().length < 20) {
      setErrorMessage('Please provide study material with at least 20 characters.');
      return;
    }

    const materialTitle = title.trim() || 'Untitled Curriculum Material';

    // If analysis hasn't been run yet, run it quickly
    let finalAnalysis = analysisResult;
    if (!finalAnalysis) {
      setIsAnalyzing(true);
      try {
        finalAnalysis = await apiService.analyseMaterial(text);
        setAnalysisResult(finalAnalysis);
      } catch (err) {
        // proceed anyway
      } finally {
        setIsAnalyzing(false);
      }
    }

    const material: StudyMaterial = {
      id: `mat_${Date.now()}`,
      title: materialTitle,
      inputType: activeTab,
      fileName: extractedInfo?.fileName,
      fileSize: extractedInfo?.fileSize,
      fileType: extractedInfo?.fileType,
      rawText: text,
      extractedText: text,
      sourceItems: [text],
      createdAt: new Date().toISOString(),
    };

    onProceedToConfig(material, finalAnalysis || undefined);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Step Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button
            onClick={onBackToDashboard}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors mb-2 cursor-pointer flex items-center gap-1"
          >
            &larr; Back to Dashboard
          </button>
          <div className="flex items-center gap-2 mb-1">
            {mode === 'enforce' && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
                Enforce Mode Active
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Step 1: Provide Study Material
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {mode === 'enforce'
              ? 'Provide study material containing the concept you want to drill into. In the next step, you will select the exact concept or question to focus on.'
              : 'Input notes, textbook excerpts, definitions, or upload documents to generate questions'}
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-center">
          <button
            onClick={() => setActiveTab('paste')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'paste'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Paste Text
          </button>
          <button
            onClick={() => setActiveTab('upload')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'upload'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Document</span>
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {errorMessage && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold text-rose-900">Input Validation Notice</p>
            <p className="mt-0.5 text-rose-700">{errorMessage}</p>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="text-rose-400 hover:text-rose-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Material Title Field */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-2">
        <label htmlFor="material-title" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
          Material Title (Optional)
        </label>
        <input
          id="material-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Chapter 4: Cellular Respiration or CS401 Distributed Systems"
          className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all text-slate-900 placeholder:text-slate-400"
        />
      </div>

      {/* Tab A: Paste Text */}
      {activeTab === 'paste' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <label htmlFor="material-content" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Study Material Text
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setTitle('Cloud Architecture & Resilience');
                  const sampleText = `Design for Failure : Assume that components can fail and design systems to recover or continue operating.\nLoose Coupling : Design components so that changes or failures in one component have minimal impact on others.\nScalability : Design systems to handle changes in workload by increasing or decreasing capacity.\nElasticity: Automatically or dynamically adjust resources to match changing demand.\nAutomation: Use software and predefined processes to reduce manual tasks and human error.`;
                  setText(sampleText);
                  runAnalysis(sampleText);
                }}
                className="text-xs px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-400 rounded-lg transition-colors cursor-pointer flex items-center gap-1 font-bold shadow-2xs"
                title="Populate with the 5 Cloud Architecture concepts"
              >
                <span>⚡ Load "Cloud Architecture"</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTitle('Cloud concepts');
                  const sampleText = `Automation: Use software and predefined processes to reduce manual tasks and human error.\nInfrastructure as Code (IaC): Define and provision infrastructure using machine-readable configuration files or templates.\nHorizontal Scaling: Add more instances or machines to distribute a workload.\nVertical Scaling: Increase or decrease the computing capacity of an existing machine.`;
                  setText(sampleText);
                  runAnalysis(sampleText);
                }}
                className="text-xs px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg transition-colors cursor-pointer flex items-center gap-1 font-semibold"
                title="Populate with the 4 Cloud concepts"
              >
                <span>⚡ Load "Cloud concepts"</span>
              </button>
              <span className="text-xs text-slate-500 font-mono">
                {wordCount} words · {characterCount} chars
              </span>
              {text.trim() && (
                <button
                  onClick={handleClearText}
                  className="text-xs font-medium text-slate-500 hover:text-rose-600 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>

          <textarea
            id="material-content"
            rows={14}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste your study notes, terms & definitions, explicit Q&A lists, or textbook paragraphs here...

Example formats supported:
- Bullet points and paragraphs
- Term: Definition
- Q: Question text? A: Answer text
- Numbered lists and summary notes"
            className="w-full p-4 text-sm font-sans bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all text-slate-900 placeholder:text-slate-400 leading-relaxed resize-y"
          />

          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => runAnalysis(text)}
              disabled={isAnalyzing || text.trim().length < 20}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 disabled:opacity-40 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAnalyzing ? 'Analyzing Curriculum...' : 'Analyze Concepts & Capacity'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Tab B: Upload Files */}
      {activeTab === 'upload' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-6">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) handleFileSelected(file);
            }}
            className={`border-2 border-dashed rounded-xl p-8 text-center transition-all ${
              isDragging
                ? 'border-indigo-500 bg-indigo-50/50'
                : 'border-slate-300 hover:border-slate-400 bg-slate-50/50'
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileSelected(file);
              }}
              accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              className="hidden"
            />

            <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 mx-auto flex items-center justify-center mb-3">
              <Upload className="w-6 h-6" />
            </div>

            <p className="text-sm font-semibold text-slate-800">
              Drag and drop your document here, or{' '}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-indigo-600 hover:text-indigo-700 underline font-semibold cursor-pointer"
              >
                browse files
              </button>
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Supports PDF (.pdf), Microsoft Word (.docx), and Plain Text (.txt) up to 15MB
            </p>
          </div>

          {/* Extraction status and preview */}
          {isExtracting && (
            <div className="p-4 bg-indigo-50/60 border border-indigo-100 rounded-xl flex items-center gap-3">
              <RefreshCw className="w-4 h-4 text-indigo-600 animate-spin" />
              <div className="text-xs text-indigo-900 font-medium">
                Parsing document and extracting textual content...
              </div>
            </div>
          )}

          {extractedInfo && text && (
            <div className="space-y-4 border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="w-5 h-5 text-indigo-600 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate">{extractedInfo.fileName}</p>
                    <p className="text-[11px] text-slate-500">
                      {extractedInfo.fileType} · {(extractedInfo.fileSize / 1024).toFixed(0)} KB ·{' '}
                      {extractedInfo.wordCount} words extracted
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                  >
                    Replace
                  </button>
                  <button
                    onClick={() => {
                      setUploadedFile(null);
                      setExtractedInfo(null);
                      setText('');
                      setAnalysisResult(null);
                    }}
                    className="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                    title="Remove file"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Extracted Text Preview */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>Extracted Text Preview</span>
                  <span className="text-slate-400 font-mono">Editable</span>
                </div>
                <textarea
                  rows={8}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="w-full p-3 text-xs font-sans bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-800 leading-relaxed resize-y"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Curriculum Analysis Card (Section 7) */}
      {analysisResult && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900">Curriculum Pre-Analysis</h3>
            </div>
            <span className="text-xs text-indigo-600 font-semibold">
              Capacity: ~{analysisResult.estimatedQuestionsCapacity} Questions
            </span>
          </div>

          <p className="text-xs text-slate-600 italic leading-relaxed">
            "{analysisResult.summary}"
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {analysisResult.concepts.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Identified Concepts
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {analysisResult.concepts.map((concept, i) => (
                    <span
                      key={i}
                      className="text-xs px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md font-medium"
                    >
                      {concept}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {analysisResult.definitions.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Core Definitions ({analysisResult.definitions.length})
                </span>
                <ul className="text-xs text-slate-600 space-y-1 max-h-28 overflow-y-auto pr-1">
                  {analysisResult.definitions.slice(0, 4).map((d, i) => (
                    <li key={i} className="truncate">
                      <strong className="text-slate-800">{d.term}:</strong> {d.definition}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {analysisResult.conflicts.length > 0 && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-amber-900">Ambiguity / Contradiction Flagged</p>
                <p>{analysisResult.conflicts.join('; ')}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Action Strip */}
      <div className="flex items-center justify-between pt-4">
        <button
          onClick={onBackToDashboard}
          className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
        >
          Cancel
        </button>

        <button
          onClick={handleContinue}
          disabled={!text.trim() || text.trim().length < 20 || isExtracting}
          className="px-6 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all shadow-sm hover:shadow flex items-center gap-2 cursor-pointer"
        >
          <span>Configure Quiz Settings</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Clear Confirmation Modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900">Clear Material Content?</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to clear your entered study text? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Keep Content
              </button>
              <button
                onClick={confirmClear}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
              >
                Clear Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

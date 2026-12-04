/**
 * Utility functions for extracting and cleaning core curriculum concepts
 */

export function cleanConceptList(concepts: string[], sourceText?: string): string[] {
  if (!concepts || !Array.isArray(concepts)) return [];

  // If sourceText is provided and contains structured definitions (e.g. "Term : Definition"),
  // the defined terms are authoritative and should be the primary concepts!
  if (sourceText && typeof sourceText === 'string' && sourceText.trim().length > 0) {
    const definedTermsFromText = extractMainConceptsFromText(sourceText);
    if (definedTermsFromText.length > 0) {
      // Find any extra custom user concepts that don't clash with defined terms
      const extraCustomConcepts: string[] = [];
      for (const c of concepts) {
        if (typeof c !== 'string') continue;
        const trimmed = c.trim().replace(/^[-*•#\d.]+\s*/, '').replace(/^["'`]|["'`]$/g, '').trim();
        if (!trimmed || trimmed.length < 3) continue;

        // Skip generic fillers
        const lower = trimmed.toLowerCase();
        if (isFillerWord(lower)) continue;

        // If it matches or is a slight typo/variation of one of the defined terms, skip
        const matchesOrTypo = definedTermsFromText.some((dt) => {
          const dtLower = dt.toLowerCase();
          if (dtLower === lower) return true;
          if (Math.abs(dtLower.length - lower.length) <= 2 && editDistance(dtLower, lower) <= 2) return true;
          return false;
        });
        if (matchesOrTypo) continue;

        // If it's a subword of any defined term, skip
        const isSubWord = definedTermsFromText.some((dt) => {
          const words = dt.toLowerCase().split(/[\s,/:;-]+/);
          return words.includes(lower);
        });
        if (isSubWord) continue;

        // Otherwise keep as valid custom concept
        if (!extraCustomConcepts.some((ex) => ex.toLowerCase() === lower)) {
          extraCustomConcepts.push(trimmed);
        }
      }

      return [...definedTermsFromText, ...extraCustomConcepts];
    }
  }

  // 1. Deduplicate by case-insensitive name and sanitize punctuation
  const unique: string[] = [];
  for (const c of concepts) {
    if (typeof c !== 'string') continue;
    // Strip bullet points, list numbers, surrounding quotes, and any colon definition suffix
    let trimmed = c
      .split(/:\s*|\s*[-—]\s*/)[0]
      .replace(/^[-*•#\d.]+\s*/, '')
      .replace(/^["'`]|["'`]$/g, '')
      .trim();

    if (!trimmed || trimmed.length < 3) continue;

    // Discard single generic words, verbs, or common fillers
    const lower = trimmed.toLowerCase();
    if (isFillerWord(lower)) continue;

    if (!unique.some((u) => u.toLowerCase() === lower)) {
      unique.push(trimmed);
    }
  }

  // 2. Eliminate single-word fragments if a multi-word concept containing them exists
  // e.g. If "Design for Failure" is present, eliminate standalone "Design" and standalone "Failure"!
  // If "Loose Coupling" is present, eliminate standalone "Loose" and standalone "Coupling"!
  const withoutSubWords = unique.filter((item) => {
    const itemLower = item.toLowerCase();
    if (!item.includes(' ')) {
      const isSubWord = unique.some((other) => {
        if (!other.includes(' ')) return false;
        const words = other.toLowerCase().split(/[\s,/:;-]+/);
        return words.includes(itemLower);
      });
      if (isSubWord) return false;
    }
    return true;
  });

  // 3. Eliminate redundant variations where one phrase contains all words of another
  // e.g. If "Design for Failure" and "Design Failure" both exist, keep "Design for Failure"
  const finalCleaned: string[] = [];
  for (const item of withoutSubWords) {
    const words = item.toLowerCase().split(/\s+/).filter((w) => !['for', 'of', 'and', 'the', 'in', 'to'].includes(w));
    const isSubsetOfExisting = withoutSubWords.some((other) => {
      if (other === item) return false;
      const otherWords = other.toLowerCase().split(/\s+/).filter((w) => !['for', 'of', 'and', 'the', 'in', 'to'].includes(w));
      // If other contains all meaningful words of item and other is longer or has connecting words
      if (words.length <= otherWords.length && other.length > item.length) {
        return words.every((w) => otherWords.includes(w));
      }
      return false;
    });

    if (!isSubsetOfExisting) {
      finalCleaned.push(item);
    }
  }

  return finalCleaned;
}

function editDistance(s1: string, s2: string): number {
  const m = s1.length;
  const n = s2.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (s1[i - 1] === s2[j - 1]) dp[i][j] = dp[i - 1][j - 1];
      else dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

function isFillerWord(lower: string): boolean {
  const fillers = [
    'assume', 'assuming', 'assumes', 'because', 'therefore', 'example', 'examples',
    'definition', 'definitions', 'overview', 'summary', 'introduction',
    'conclusion', 'question', 'questions', 'answer', 'answers', 'note', 'notes',
    'concept', 'concepts', 'important', 'core', 'main', 'basic', 'general',
    'use', 'using', 'uses', 'increase', 'increasing', 'decrease', 'decreasing',
    'reduce', 'reducing', 'match', 'matching', 'handle', 'handling', 'provide',
    'providing', 'distribute', 'distributing', 'recover', 'continue', 'operating',
    'minimal', 'impact', 'workload', 'capacity', 'changing', 'demand', 'manual',
    'tasks', 'human', 'error', 'system', 'systems', 'component', 'components',
    'failure', 'failures', 'design', 'designs', 'loose', 'coupling'
  ];
  return fillers.includes(lower);
}

export function extractMainConceptsFromText(text: string): string[] {
  if (!text || typeof text !== 'string') return [];

  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const mainTerms: string[] = [];

  // Pattern 1: Look for term definitions or bullet points like "Term : Definition" or "- Term: Definition"
  for (const line of lines) {
    if (line.includes(':') || line.includes(' - ') || line.includes(' — ')) {
      const parts = line.split(/:\s*|\s*[-—]\s*/);
      if (parts.length >= 2) {
        let term = parts[0]
          .replace(/^[-*•#\d.]+\s*/, '') // Remove list markers like "1. ", "- ", "# "
          .trim()
          .replace(/^["'`]|["'`]$/g, '')
          .trim();

        // Valid concept term: between 3 and 45 characters, not a full sentence
        const lower = term.toLowerCase();
        if (
          term.length >= 3 &&
          term.length <= 45 &&
          !lower.startsWith('note') &&
          !lower.startsWith('example') &&
          !lower.startsWith('q:') &&
          !lower.startsWith('question:') &&
          !lower.startsWith('http')
        ) {
          if (!mainTerms.some((t) => t.toLowerCase() === lower)) {
            mainTerms.push(term);
          }
        }
      }
    }
  }

  // If definitions were identified in the material, return ONLY those terms!
  if (mainTerms.length > 0) {
    return cleanConceptList(mainTerms).slice(0, 10);
  }

  // Pattern 2: Section headers e.g. "### Scalability" or "Phase 1: Glycolysis"
  for (const line of lines) {
    const headerMatch = line.match(/^(?:#+\s*|(?:Phase|Part|Section|Chapter)\s*\d+[:.-]\s*)([A-Za-z0-9\s,&/()-]{3,45})$/);
    if (headerMatch && headerMatch[1]) {
      const term = headerMatch[1].trim();
      if (!mainTerms.some((t) => t.toLowerCase() === term.toLowerCase())) {
        mainTerms.push(term);
      }
    }
  }

  if (mainTerms.length > 0) {
    return cleanConceptList(mainTerms).slice(0, 10);
  }

  // Pattern 3: Capitalized key multi-word phrases (e.g. "Distributed Systems", "CAP Theorem")
  const phraseMatches = text.match(/\b([A-Z][a-z]+(?:\s+(?:for|of|and|in|to|the)?\s+[A-Z][a-z]+)+)\b/g);
  if (phraseMatches) {
    for (const p of phraseMatches) {
      const trimmed = p.trim();
      if (trimmed.length >= 4 && trimmed.length <= 40) {
        if (!mainTerms.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
          mainTerms.push(trimmed);
        }
      }
    }
  }

  const result = cleanConceptList(mainTerms);
  return result.length > 0 ? result.slice(0, 10) : ['Core Concept'];
}

const { DEFAULT_MODERATION_KEYWORDS } = require('../config/constants');

let externalAiProvider = null;

/**
 * Registers an optional external AI moderation provider for future multilingual/context-aware checks.
 * Provider signature: async ({ title, description, languageHint }) => ({ isFlagged, reason, categories, confidence })
 */
function registerAiModerationProvider(providerFn) {
  if (typeof providerFn === 'function') {
    externalAiProvider = providerFn;
  }
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Analyzes complaint text using the configurable keyword moderation foundation.
 * Note: This does NOT auto-reject complaints so genuine grievances using urgent/strong language
 * are preserved for human review.
 */
async function analyzeContent({ title = '', description = '', customKeywords = [] }) {
  const combinedText = `${title}\n${description}`.toLowerCase();
  const keywordPool = Array.from(
    new Set(
      (customKeywords && customKeywords.length > 0 ? customKeywords : DEFAULT_MODERATION_KEYWORDS)
        .map((kw) => String(kw).trim().toLowerCase())
        .filter(Boolean)
    )
  );

  const matchedKeywords = [];
  for (const kw of keywordPool) {
    const pattern = new RegExp(`\\b${escapeRegex(kw)}\\b`, 'i');
    if (pattern.test(combinedText)) {
      matchedKeywords.push(kw);
    }
  }

  let aiResult = null;
  if (externalAiProvider) {
    try {
      aiResult = await externalAiProvider({ title, description });
    } catch (err) {
      // Fail open on external AI error so student grievance submission is never blocked
      aiResult = null;
    }
  }

  const isFlagged = matchedKeywords.length > 0 || Boolean(aiResult?.isFlagged);
  const reasons = [];
  if (matchedKeywords.length > 0) {
    reasons.push(`Matched configurable moderation keyword(s): ${matchedKeywords.join(', ')}`);
  }
  if (aiResult?.isFlagged && aiResult.reason) {
    reasons.push(aiResult.reason);
  }

  return {
    moderationStatus: isFlagged ? 'Flagged' : 'Clean',
    matchedKeywords,
    moderationReason: reasons.join(' | '),
    provider: aiResult ? 'hybrid-ai-keyword' : 'keyword-foundation-v1',
  };
}

module.exports = {
  analyzeContent,
  registerAiModerationProvider,
};

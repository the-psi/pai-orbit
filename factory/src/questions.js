'use strict';
// The agent's own suggestion on a question it asks. It is advice for the person who answers and
// nothing else: the factory never takes it as the answer, however long the question stays open.

const MAX_ANSWER = 300;
const MAX_REASON = 500;

const text = (value, max) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const loose = (value) => String(value).replace(/\s+/g, ' ').trim().toLowerCase();
// "None", "n/a", "no recommendation" and the like mean the agent has no suggestion.
const NOTHING = /^(none|n\/?a|no (recommendation|suggestion|preference)|unknown|-+)\.?$/i;

/**
 * Tidy the suggestion on each question as the agent returned it.
 * - No usable suggestion: both fields are removed, so the page shows none.
 * - The suggestion names one of the options, whatever its case or spacing: it becomes that option's
 *   exact text, so the page can mark the option.
 * - Anything else is kept as a suggestion in the agent's own words.
 * Every other field of a question is passed through untouched.
 */
function cleanQuestions(questions) {
  return (Array.isArray(questions) ? questions : []).filter((q) => q && typeof q === 'object').map((q) => {
    const { recommended, recommendedBecause, ...rest } = q;
    let pick = text(recommended, MAX_ANSWER);
    if (!pick || NOTHING.test(pick)) return rest;
    const options = Array.isArray(rest.options) ? rest.options.filter((o) => typeof o === 'string') : [];
    const same = options.find((o) => loose(o) === loose(pick));
    if (same) pick = same;
    const out = { ...rest, recommended: pick };
    const because = text(recommendedBecause, MAX_REASON);
    if (because) out.recommendedBecause = because;
    return out;
  });
}

/** One line for the ticket comment, or '' when the agent suggested nothing. */
function suggestionLine(q) {
  if (!q.recommended) return '';
  return `The agent would choose: ${q.recommended}${q.recommendedBecause ? ` (${q.recommendedBecause})` : ''}. This is a suggestion only; your answer decides.`;
}

module.exports = { cleanQuestions, suggestionLine };

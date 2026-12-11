'use strict';
// The agent's suggestion on a question: tidied before it is shown, and never taken as the answer.

const test = require('node:test');
const assert = require('node:assert/strict');
const { cleanQuestions, suggestionLine } = require('../src/questions');
const { makeRig } = require('./helpers');

const Q = { question: 'Which rate?', why: 'It sets the tax.', options: ['19%', '20% of subtotal'] };

test('a question with no suggestion is passed through unchanged', () => {
  assert.deepEqual(cleanQuestions([Q]), [Q]);
  assert.deepEqual(cleanQuestions([{ question: 'Text?', why: 'Unknown.' }]), [{ question: 'Text?', why: 'Unknown.' }]);
});

test('an empty or "none" suggestion is removed, together with its reason', () => {
  for (const none of ['', '   ', 'None', 'n/a', 'No recommendation.', '-', null, undefined, 7, {}]) {
    assert.deepEqual(cleanQuestions([{ ...Q, recommended: none, recommendedBecause: 'Because.' }]), [Q], `suggestion ${JSON.stringify(none)}`);
  }
});

test('a suggestion that names an option becomes that option\'s exact text', () => {
  const [q] = cleanQuestions([{ ...Q, recommended: '  20%   OF subtotal ', recommendedBecause: ' The other regions do this. ' }]);
  assert.equal(q.recommended, '20% of subtotal');
  assert.equal(q.recommendedBecause, 'The other regions do this.');
});

test('a suggestion that is not one of the options is kept in the agent\'s words', () => {
  assert.equal(cleanQuestions([{ ...Q, recommended: '21%' }])[0].recommended, '21%');
  assert.equal(cleanQuestions([{ question: 'Text?', why: 'Unknown.', recommended: 'Hello' }])[0].recommended, 'Hello');
});

test('a reason without a suggestion is dropped, and a non-text reason is dropped', () => {
  assert.deepEqual(cleanQuestions([{ ...Q, recommendedBecause: 'Because.' }]), [Q]);
  assert.deepEqual(cleanQuestions([{ ...Q, recommended: '19%', recommendedBecause: 5 }]), [{ ...Q, recommended: '19%' }]);
});

test('long text is cut and a broken question list does not throw', () => {
  const [q] = cleanQuestions([{ ...Q, recommended: 'x'.repeat(1000), recommendedBecause: 'y'.repeat(2000) }]);
  assert.equal(q.recommended.length, 300);
  assert.equal(q.recommendedBecause.length, 500);
  assert.deepEqual(cleanQuestions(undefined), []);
  assert.deepEqual(cleanQuestions([null, 'text', Q]), [Q]);
});

test('the ticket line says it is a suggestion only', () => {
  assert.equal(suggestionLine(Q), '');
  assert.equal(suggestionLine({ ...Q, recommended: '19%', recommendedBecause: 'Germany uses it' }),
    'The agent would choose: 19% (Germany uses it). This is a suggestion only; your answer decides.');
});

test('the suggestion is shown on the ticket and the page, and is never used as the answer', async (t) => {
  let asked = false;
  const question = { ...Q, recommended: '19%', recommendedBecause: 'The Germany region uses 19%.' };
  const rig = makeRig({
    handler: (req) => {
      if (req.stage === 'groom' && !asked) { asked = true; return { result: { status: 'needs_input', summary: '', questions: [question, { question: 'Rounding?', why: 'Totals.', recommended: '' }] } }; }
      return undefined;
    },
  });
  t.after(rig.cleanup);
  await rig.addTicket('1', { reporter: 'alice' });
  await rig.factory.runUntilIdle();

  const comment = rig.comments('1').find((c) => c.body.includes('Which rate?'));
  assert.match(comment.body, /The agent would choose: 19% \(The Germany region uses 19%\.\)\. This is a suggestion only; your answer decides\./);
  assert.equal(comment.body.split('The agent would choose').length - 1, 1, 'a question with no suggestion gets no suggestion line');
  assert.deepEqual(rig.run('1').pending.questions, [question, { question: 'Rounding?', why: 'Totals.' }]);

  // Past the reminder, with nobody answering, the suggestion does not become the answer.
  rig.now.advanceHours(5);
  await rig.factory.runUntilIdle();
  await rig.factory.runUntilIdle();
  assert.ok(rig.comments('1').some((c) => /reminder/i.test(c.body)), 'expected a reminder by now');
  assert.equal(rig.run('1').status, 'waiting_answer');
  assert.deepEqual(rig.runner.calls.map((c) => c.stage), ['groom']);

  await rig.board.comment('1', 'Use 20%. Round half up.', 'alice');
  await rig.factory.runUntilIdle();
  const prompt = rig.runner.calls[1].prompt;
  assert.match(prompt, /Use 20%\. Round half up\./);
  assert.ok(!prompt.includes('The agent would choose'), 'the suggestion must not reach the agent as if it were an answer');
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { cleanAmount, badgeForAmount, goalProgress, shortAddress, escapeHtml } = require('../frontend/logic.js');

test('donation amounts accept positive 18-decimal ERC-20 values', () => {
  assert.equal(cleanAmount('25.50'), '25.50');
  assert.equal(cleanAmount('0.000000000000000001'), '0.000000000000000001');
  for (const bad of ['0', '0.000', '-1', '1e4', '1..5', '', '1.1234567890123456789']) {
    assert.throws(() => cleanAmount(bad));
  }
});

test('badge thresholds match the approved 10, 30 and 75 AAS', () => {
  assert.equal(badgeForAmount(0).tier, 0);
  assert.equal(badgeForAmount(9.99).tier, 0);
  assert.equal(badgeForAmount(10).name, 'Aasra Supporter');
  assert.equal(badgeForAmount(30).name, 'Aasra Advocate');
  assert.equal(badgeForAmount(74.99).tier, 2);
  assert.equal(badgeForAmount(75).name, 'Aasra Champion');
  assert.equal(badgeForAmount(100).progress, 100);
});

test('goal percentages clamp at 100 percent but do not cap donations', () => {
  assert.equal(goalProgress(10, 100), 10);
  assert.equal(goalProgress(100, 100), 100);
  assert.equal(goalProgress(250, 100), 100);
  assert.equal(goalProgress(0, 0), 0);
});

test('untrusted public explanation strings are escaped', () => {
  assert.equal(escapeHtml('<img src=x onerror="evil()">'), '&lt;img src=x onerror=&quot;evil()&quot;&gt;');
  assert.equal(shortAddress('0x0123456789ABCDEF0123456789abcdef01234567'), '0x0123…4567');
});

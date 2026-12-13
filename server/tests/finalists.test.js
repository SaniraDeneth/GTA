import test from 'node:test';
import assert from 'node:assert/strict';
import { validateFinalists } from '../src/services/eventContent.js';

const sampleTeam = (n, overrides = {}) => ({
  id: `fin-${n}`,
  teamName: `Team ${n}`,
  university: `University ${n}`,
  projectTitle: `Game ${n}`,
  published: true,
  ...overrides,
});

test('validateFinalists: accepts up to 6 finalist teams with universities', () => {
  const list = [1, 2, 3, 4, 5, 6].map((n) => sampleTeam(n));
  const result = validateFinalists(list);
  assert.equal(result.length, 6);
  assert.equal(result[0].teamName, 'Team 1');
  assert.equal(result[0].university, 'University 1');
  assert.equal(result[5].order, 5);
});

test('validateFinalists: rejects more than 6 finale teams', () => {
  const list = [1, 2, 3, 4, 5, 6, 7].map((n) => sampleTeam(n));
  assert.throws(() => validateFinalists(list), /At most 6 finale teams/);
});

test('validateFinalists: requires teamName and university', () => {
  assert.throws(() => validateFinalists([sampleTeam(1, { teamName: '   ' })]), /Team name must be non-empty/);
  assert.throws(() => validateFinalists([sampleTeam(1, { university: '' })]), /University must be non-empty/);
});

test('validateFinalists: rejects duplicate finalist IDs', () => {
  assert.throws(() => validateFinalists([sampleTeam(1, { id: 'dup' }), sampleTeam(2, { id: 'dup' })]), /unique/);
});

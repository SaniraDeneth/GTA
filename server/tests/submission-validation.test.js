import test from 'node:test';
import assert from 'node:assert/strict';
import { validateSubmissionInput } from '../src/controllers/submission.controller.js';

const validPayload = {
  title: 'Cyber Drift',
  description: 'A single-player offline cyberpunk racing game.',
  driveUrl: 'https://drive.google.com/drive/folders/1abcXYZ',
  playableUrl: 'https://drive.google.com/file/d/build123/view',
  videoUrl: 'https://drive.google.com/file/d/video123/view',
  documentUrl: 'https://drive.google.com/file/d/doc123/view',
  projectUrl: 'https://drive.google.com/drive/folders/project123',
  repoUrl: '',
};

test('validateSubmissionInput: accepts valid deliverables without GitHub repoUrl', () => {
  const result = validateSubmissionInput(validPayload);
  assert.equal(result.valid, true);
  assert.deepEqual(result.fields, {});
  assert.equal(result.data.repoUrl, '');
});

test('validateSubmissionInput: requires all 5 deliverable links', () => {
  const result = validateSubmissionInput({
    title: 'Cyber Drift',
    description: 'Offline game',
    repoUrl: 'https://github.com/team/cyber-drift',
  });
  assert.equal(result.valid, false);
  assert.ok(result.fields.driveUrl);
  assert.ok(result.fields.playableUrl);
  assert.ok(result.fields.videoUrl);
  assert.ok(result.fields.documentUrl);
  assert.ok(result.fields.projectUrl);
  assert.equal(result.fields.repoUrl, undefined);
});

test('validateSubmissionInput: rejects invalid optional GitHub URL when provided', () => {
  const result = validateSubmissionInput({
    ...validPayload,
    repoUrl: 'https://example.com/not-github',
  });
  assert.equal(result.valid, false);
  assert.ok(result.fields.repoUrl);
});

test('validateSubmissionInput: accepts valid optional GitHub URL when provided', () => {
  const result = validateSubmissionInput({
    ...validPayload,
    repoUrl: 'https://github.com/team/cyber-drift',
  });
  assert.equal(result.valid, true);
  assert.equal(result.data.repoUrl, 'https://github.com/team/cyber-drift');
});

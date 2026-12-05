
import Submission from '../models/Submission.js';

import Registration from '../models/Registration.js';
import EventSettings from '../models/EventSettings.js';

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return ['http:', 'https:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

export function validateSubmissionInput(body = {}) {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const driveUrl = typeof body.driveUrl === 'string' ? body.driveUrl.trim() : '';
  const playableUrl = typeof body.playableUrl === 'string' ? body.playableUrl.trim() : '';
  const videoUrl = typeof body.videoUrl === 'string' ? body.videoUrl.trim() : '';
  const documentUrl = typeof body.documentUrl === 'string' ? body.documentUrl.trim() : '';
  const projectUrl = typeof body.projectUrl === 'string' ? body.projectUrl.trim() : '';
  const repoUrl = typeof body.repoUrl === 'string' ? body.repoUrl.trim() : '';

  const fields = {};

  if (!title) fields.title = 'Please enter your game title.';
  if (!description) fields.description = 'Please enter your game description.';

  const requiredLinks = [
    ['driveUrl', driveUrl, 'Google Drive folder link'],
    ['playableUrl', playableUrl, 'Packaged game link'],
    ['videoUrl', videoUrl, 'Pre-recorded gameplay video link'],
    ['documentUrl', documentUrl, 'Supporting document link'],
    ['projectUrl', projectUrl, 'Complete game project link'],
  ];

  for (const [key, value, label] of requiredLinks) {
    if (!value) {
      fields[key] = `Please enter your ${label}.`;
    } else if (!isValidHttpUrl(value)) {
      fields[key] = `Please enter a valid ${label} (http:// or https://).`;
    }
  }

  if (repoUrl) {
    let validGitHub = false;
    try {
      const parsedRepoUrl = new URL(repoUrl);
      validGitHub =
        ['http:', 'https:'].includes(parsedRepoUrl.protocol) &&
        parsedRepoUrl.hostname === 'github.com' &&
        parsedRepoUrl.pathname.split('/').filter(Boolean).length >= 2;
    } catch {
      validGitHub = false;
    }
    if (!validGitHub) {
      fields.repoUrl = 'Please provide a valid GitHub repository URL.';
    }
  }

  return {
    valid: Object.keys(fields).length === 0,
    fields,
    data: {
      title,
      description,
      driveUrl,
      playableUrl,
      videoUrl,
      documentUrl,
      projectUrl,
      repoUrl,
    },
  };
}
export async function getSubmission(req, res, next) {
  try {
    const teamId = req.user?.teamId;

    if (!teamId) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'TEAM_NOT_FOUND',
          message: 'No team is associated with this account.'
        }
      });
    }

    const submission = await Submission.findOne({ teamId });

    return res.status(200).json({
      success: true,
      data: submission
    });
  } catch (error) {
    next(error);
  }
}

// Create or update the team's submission
export async function saveSubmission(req, res, next) {
  try {
    const teamId = req.user?.teamId;

    if (!teamId) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'TEAM_NOT_FOUND',
          message: 'No team is associated with this account.'
        }
      });
    }

    const registration = await Registration.findOne({ teamId });

    if (!registration || registration.status !== 'approved') {
      return res.status(403).json({
        success: false,
        error: {
          code: 'REGISTRATION_NOT_APPROVED',
          message: 'Your team must be approved before submitting a game.'
        }
      });
    }

    const settings = await EventSettings.findById('current');

    if (!settings) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'SUBMISSION_CLOSED',
          message: 'Submission settings are not available.'
        }
      });
    }

    const now = new Date();
    const mode = settings.submissionMode;

    const opensAt = settings.milestones?.submissionOpensAt;
const closesAt = settings.milestones?.submissionClosesAt;

          const isOpen =
     mode === 'force_open' ||
  (mode === 'auto' &&
    opensAt &&
    closesAt &&
    new Date(opensAt) <= now &&
    new Date(closesAt) > now);

    if (!isOpen || mode === 'force_closed') {
      return res.status(403).json({
        success: false,
        error: {
          code: 'SUBMISSION_CLOSED',
          message: 'The game submission period is closed.'
        }
      });
    }
    const validation = validateSubmissionInput(req.body);
    if (!validation.valid) {
      const firstError = Object.values(validation.fields)[0] || 'Please correct the highlighted fields.';
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: firstError,
          fields: validation.fields,
        },
      });
    }

    const {
      title,
      description,
      driveUrl,
      playableUrl,
      videoUrl,
      documentUrl,
      projectUrl,
      repoUrl,
    } = validation.data;

    const submission = await Submission.findOneAndUpdate(
      { teamId },
      {
        $set: {
          title,
          description,
          driveUrl,
          playableUrl,
          videoUrl,
          documentUrl,
          projectUrl,
          repoUrl,
          submittedAt: now
        }
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Game submission saved successfully.',
      data: submission
    });
  } catch (error) {
    next(error);
  }
}

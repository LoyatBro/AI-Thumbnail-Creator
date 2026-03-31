const express = require('express');
const multer = require('multer');
const { generateThumbnail } = require('../services/geminiService');

const router = express.Router();

const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg']);
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 2
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(new Error('Unsupported file type. Please upload PNG, JPG, or JPEG images only.'));
    }
    return cb(null, true);
  }
});

const sanitizeInstructionText = (value, maxLength = 800) => {
  if (!value || typeof value !== 'string') {
    return '';
  }

  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>`$\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
};

const allowedModes = new Set(['face-swap', 'style-adaptation']);
const allowedTextStyles = new Set(['bold-youtube', 'clean-minimal', 'cinematic']);
const allowedTextPositions = new Set(['top', 'center', 'bottom']);
const allowedVisualStyles = new Set(['realistic', 'dramatic-viral', 'clean-professional']);

router.post(
  '/generate-thumbnail',
  upload.fields([
    { name: 'referenceImage', maxCount: 1 },
    { name: 'portraitImage', maxCount: 1 }
  ]),
  async (req, res) => {
    try {
      const referenceImage = req.files?.referenceImage?.[0];
      const portraitImage = req.files?.portraitImage?.[0];

      if (!referenceImage || !portraitImage) {
        return res.status(400).json({
          error: 'Both a reference thumbnail and a portrait photo are required.'
        });
      }

      const mode = sanitizeInstructionText(req.body.mode, 30) || 'face-swap';
      if (!allowedModes.has(mode)) {
        return res.status(400).json({ error: 'Invalid mode selected.' });
      }

      const textStyle = sanitizeInstructionText(req.body.textStyle, 40) || 'bold-youtube';
      const textPosition = sanitizeInstructionText(req.body.textPosition, 20) || 'bottom';
      const visualStyle = sanitizeInstructionText(req.body.visualStyle, 40) || 'dramatic-viral';

      if (!allowedTextStyles.has(textStyle)) {
        return res.status(400).json({ error: 'Invalid text style selected.' });
      }

      if (!allowedTextPositions.has(textPosition)) {
        return res.status(400).json({ error: 'Invalid text position selected.' });
      }

      if (!allowedVisualStyles.has(visualStyle)) {
        return res.status(400).json({ error: 'Invalid visual style selected.' });
      }

      const customText = sanitizeInstructionText(req.body.customText, 120);
      const extraInstructions = sanitizeInstructionText(req.body.extraInstructions, 500);

      const result = await generateThumbnail({
        mode,
        customText,
        extraInstructions,
        textStyle,
        textPosition,
        visualStyle,
        referenceImage,
        portraitImage
      });

      return res.json({
        imageBase64: result.imageBase64,
        mimeType: result.mimeType || 'image/png',
        width: 1280,
        height: 720,
        model: result.model
      });
    } catch (error) {
      const message = error?.message || 'Failed to generate thumbnail.';
      const status = error?.statusCode || 500;
      console.error('[generate-thumbnail] Error:', message);
      return res.status(status).json({ error: message });
    }
  }
);

router.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'Each image must be 10MB or smaller.' });
    }
    return res.status(400).json({ error: 'File upload error. Please re-check your files.' });
  }

  if (err) {
    return res.status(400).json({ error: err.message });
  }

  return res.status(500).json({ error: 'Unknown upload error occurred.' });
});

module.exports = router;

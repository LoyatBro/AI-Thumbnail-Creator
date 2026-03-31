const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash-image';
const TARGET_WIDTH = 1280;
const TARGET_HEIGHT = 720;

const textStyleMap = {
  'bold-youtube': 'bold YouTube style lettering with high contrast and strong readability',
  'clean-minimal': 'clean minimal typography with modern spacing and subtle emphasis',
  cinematic: 'cinematic typography with dramatic but legible visual impact'
};

const textPositionMap = {
  top: 'near the top area while avoiding collision with faces',
  center: 'in the center area with careful subject separation',
  bottom: 'near the bottom area while staying fully legible'
};

const visualStyleMap = {
  realistic: 'realistic and natural with believable lighting',
  'dramatic-viral': 'dramatic viral YouTube style with punchy contrast and high clickability',
  'clean-professional': 'clean professional style with polished balance and clarity'
};

function ensureApiKey() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const error = new Error('Missing GEMINI_API_KEY in environment variables.');
    error.statusCode = 500;
    throw error;
  }

  return apiKey;
}

function buildPrompt({
  mode,
  customText,
  extraInstructions,
  textStyle,
  textPosition,
  visualStyle
}) {
  const baseRules = [
    'You are generating ONE final polished YouTube thumbnail image.',
    `Output requirements: strict 16:9 frame, exactly ${TARGET_WIDTH}x${TARGET_HEIGHT}.`,
    'Preserve clickability, visual hierarchy, and crisp readability at small sizes.',
    `Overall look preference: ${visualStyleMap[visualStyle]}.`,
    'Do not add watermarks, logos, signatures, UI overlays, or extra unrelated objects.',
    'Use the first image as the reference thumbnail and the second image as the identity portrait reference.',
    'Prioritize strong facial similarity to the portrait identity.'
  ];

  const modePrompt =
    mode === 'face-swap'
      ? [
          'MODE: FACE SWAP',
          'Use the uploaded thumbnail as the base composition.',
          'Replace only the visible face/head region of the main subject with the portrait identity, unless additional edits are requested.',
          'Preserve background, composition, camera angle, framing, lighting direction, thumbnail energy, and mood as much as possible.',
          'Keep the result realistic, polished, and suitable for a clickable YouTube thumbnail.'
        ]
      : [
          'MODE: STYLE ADAPTATION',
          'Use the uploaded thumbnail as style and composition reference.',
          'Recreate a new thumbnail featuring the portrait person as the subject.',
          'Preserve aesthetic language, color grading, contrast, visual hierarchy, and YouTube thumbnail vibe.',
          'Keep strong identity fidelity to the portrait while adapting to the reference style.'
        ];

  const textPrompt = customText
    ? [
        'TEXT OVERLAY: ENABLED',
        `Render this exact text: "${customText}".`,
        `Text style: ${textStyleMap[textStyle]}.`,
        `Text position: ${textPositionMap[textPosition]}.`,
        'Ensure text is clean, legible, and visually integrated with the thumbnail design.'
      ]
    : ['TEXT OVERLAY: DISABLED unless needed for faithful reconstruction.'];

  const extraPrompt = extraInstructions
    ? [
        'ADDITIONAL CONSTRAINTS (lower priority than core task):',
        extraInstructions
      ]
    : [];

  return [...baseRules, ...modePrompt, ...textPrompt, ...extraPrompt].join('\n');
}

function encodeImagePart(file) {
  const mimeType = file.mimetype === 'image/jpg' ? 'image/jpeg' : file.mimetype;
  return {
    inlineData: {
      data: file.buffer.toString('base64'),
      mimeType
    }
  };
}

function extractImageFromResponse(responseBody) {
  const candidates = responseBody?.candidates || [];

  for (const candidate of candidates) {
    const parts = candidate?.content?.parts || [];
    for (const part of parts) {
      if (part?.inlineData?.data) {
        return {
          imageBase64: part.inlineData.data,
          mimeType: part.inlineData.mimeType || 'image/png'
        };
      }
    }
  }

  return null;
}

async function generateThumbnail({
  mode,
  customText,
  extraInstructions,
  textStyle,
  textPosition,
  visualStyle,
  referenceImage,
  portraitImage
}) {
  const apiKey = ensureApiKey();
  const prompt = buildPrompt({
    mode,
    customText,
    extraInstructions,
    textStyle,
    textPosition,
    visualStyle
  });

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              encodeImagePart(referenceImage),
              encodeImagePart(portraitImage)
            ]
          }
        ],
        generationConfig: {
          responseModalities: ['IMAGE', 'TEXT']
        }
      })
    });
  } catch (apiError) {
    const err = new Error(
      `Gemini request failed: ${apiError?.message || 'Unknown API error'}`
    );
    err.statusCode = 502;
    throw err;
  }

  let body;
  try {
    body = await response.json();
  } catch {
    const err = new Error('Gemini API returned a non-JSON response.');
    err.statusCode = 502;
    throw err;
  }

  if (!response.ok) {
    const apiMessage = body?.error?.message || 'Gemini API request failed.';
    const err = new Error(`Gemini request failed: ${apiMessage}`);
    err.statusCode = response.status >= 400 && response.status < 500 ? 400 : 502;
    throw err;
  }

  const image = extractImageFromResponse(body);
  if (!image) {
    const err = new Error(
      'Gemini returned no image output. Try again with clearer source images or prompt options.'
    );
    err.statusCode = 502;
    throw err;
  }

  return {
    ...image,
    model: GEMINI_MODEL
  };
}

module.exports = {
  GEMINI_MODEL,
  TARGET_WIDTH,
  TARGET_HEIGHT,
  generateThumbnail
};

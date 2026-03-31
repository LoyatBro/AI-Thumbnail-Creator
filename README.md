# YouTube Thumbnail Remix

YouTube Thumbnail Remix is a local Node.js + Express web app that lets you upload:

1. A reference thumbnail / cover image
2. A portrait photo

Then generate a new polished **YouTube-formatted 16:9 thumbnail** (target **1280x720**) using Gemini image editing/generation. You can choose:

- **Face swap mode** (replace visible face/head while preserving composition)
- **Style adaptation mode** (preserve thumbnail style while rebuilding subject from portrait)

You can also add optional text overlay and extra instructions.

## Features

- Two-source image upload (reference + portrait)
- Mode selection: face swap or style adaptation
- Optional custom text overlay
- Text style options: bold YouTube, clean minimal, cinematic
- Text position options: top, center, bottom
- Visual style options: realistic, dramatic/viral, clean professional
- Live source image previews
- In-app generated result preview card with YouTube 16:9 + 1280x720 indicator
- Download generated result
- Upload validation (PNG/JPG/JPEG, 10MB max each)
- Uploads handled in memory only (not stored permanently)

## Tech Stack

- Backend: Node.js + Express
- Frontend: plain HTML, CSS, vanilla JavaScript
- Upload handling: multer memory storage
- Image generation/editing: Google Gemini API via direct REST call (no Gemini SDK dependency required)

## Environment Variables

Create a `.env` file in the project root:

```env
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-2.5-flash-image
PORT=3000
```

### Changing the Gemini model

The model is isolated in one constant in `services/geminiService.js`:

```js
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash-image';
```

Change `GEMINI_MODEL` in `.env` and restart the server.

## Install & Run Locally

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env` and set your API key:

```bash
cp .env.example .env
# then edit .env and set GEMINI_API_KEY
```

3. Start server:

```bash
npm start
```

4. Open local preview:

- **http://localhost:3000**

## API Endpoint

### `POST /api/generate-thumbnail`

Multipart form-data fields:

- `referenceImage` (PNG/JPG/JPEG, required, <=10MB)
- `portraitImage` (PNG/JPG/JPEG, required, <=10MB)
- `mode` (`face-swap` or `style-adaptation`)
- `customText` (optional)
- `extraInstructions` (optional, sanitized)
- `textStyle` (`bold-youtube`, `clean-minimal`, `cinematic`)
- `textPosition` (`top`, `center`, `bottom`)
- `visualStyle` (`realistic`, `dramatic-viral`, `clean-professional`)

Returns generated image as base64 + MIME type for browser preview/download.

## Safety Notes

- Do not expose API keys in browser code (this app keeps Gemini calls server-side).
- Upload only images you own or have permission to edit.
- Extra instructions are sanitized and treated as add-on constraints, not core task replacement.
- Unsupported file types are rejected.

## Troubleshooting

- **Missing API key error**: Ensure `.env` has a valid `GEMINI_API_KEY`.
- **No generated image returned**: Try clearer source images and simpler extra instructions.
- **Upload blocked**: Confirm file type is PNG/JPG/JPEG and each file is <=10MB.
- **Port in use**: set another `PORT` in `.env` and restart.

- **npm 403 Forbidden during `npm install`**: this usually means your network/proxy or company security policy blocks access to `https://registry.npmjs.org`.
  - Check proxy env vars: `HTTP_PROXY`, `HTTPS_PROXY`, `http_proxy`, `https_proxy`
  - If they are incorrect, remove them and retry:
    - `unset HTTP_PROXY HTTPS_PROXY http_proxy https_proxy` (macOS/Linux)
    - then run `npm install` again
  - If you are on a corporate network, ask your admin to allow npm registry access.

---
After startup, local browser preview is available at **http://localhost:3000**.


### Why no Gemini SDK package?

This project intentionally uses the Gemini REST API directly from the backend service to reduce install issues in restrictive npm environments and keep API keys server-side only.

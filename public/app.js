const form = document.getElementById('thumbnailForm');
const generateBtn = document.getElementById('generateBtn');
const resetBtn = document.getElementById('resetBtn');
const errorBox = document.getElementById('errorBox');
const loadingState = document.getElementById('loadingState');

const referenceInput = document.getElementById('referenceImage');
const portraitInput = document.getElementById('portraitImage');

const referencePreview = document.getElementById('referencePreview');
const portraitPreview = document.getElementById('portraitPreview');
const resultPreview = document.getElementById('resultPreview');
const resultPlaceholder = document.getElementById('resultPlaceholder');
const downloadBtn = document.getElementById('downloadBtn');

function setError(message = '') {
  if (!message) {
    errorBox.classList.add('hidden');
    errorBox.textContent = '';
    return;
  }

  errorBox.textContent = message;
  errorBox.classList.remove('hidden');
}

function validateFile(file) {
  if (!file) return 'Please select an image file.';

  const allowed = ['image/png', 'image/jpeg', 'image/jpg'];
  if (!allowed.includes(file.type)) {
    return 'Only PNG/JPG/JPEG files are supported.';
  }

  const maxSize = 10 * 1024 * 1024;
  if (file.size > maxSize) {
    return 'Each image must be 10MB or smaller.';
  }

  return '';
}

function updateGenerateButtonState() {
  const refFile = referenceInput.files?.[0];
  const portraitFile = portraitInput.files?.[0];
  generateBtn.disabled = !(refFile && portraitFile);
}

function showPreview(file, imgEl) {
  const reader = new FileReader();
  reader.onload = () => {
    imgEl.src = reader.result;
    imgEl.style.display = 'block';
  };
  reader.readAsDataURL(file);
}

function handleImageInputChange(inputEl, previewEl) {
  const file = inputEl.files?.[0];
  if (!file) {
    previewEl.removeAttribute('src');
    previewEl.style.display = 'none';
    updateGenerateButtonState();
    return;
  }

  const validationError = validateFile(file);
  if (validationError) {
    setError(validationError);
    inputEl.value = '';
    previewEl.removeAttribute('src');
    previewEl.style.display = 'none';
    updateGenerateButtonState();
    return;
  }

  setError();
  showPreview(file, previewEl);
  updateGenerateButtonState();
}

referenceInput.addEventListener('change', () => handleImageInputChange(referenceInput, referencePreview));
portraitInput.addEventListener('change', () => handleImageInputChange(portraitInput, portraitPreview));

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  setError();

  const referenceFile = referenceInput.files?.[0];
  const portraitFile = portraitInput.files?.[0];

  if (!referenceFile || !portraitFile) {
    setError('Please upload both source images before generating.');
    return;
  }

  const refError = validateFile(referenceFile);
  const portraitError = validateFile(portraitFile);
  if (refError || portraitError) {
    setError(refError || portraitError);
    return;
  }

  loadingState.classList.remove('hidden');
  generateBtn.disabled = true;

  const formData = new FormData(form);

  try {
    const response = await fetch('/api/generate-thumbnail', {
      method: 'POST',
      body: formData
    });

    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload.error || 'Failed to generate thumbnail.');
    }

    const mimeType = payload.mimeType || 'image/png';
    const dataUrl = `data:${mimeType};base64,${payload.imageBase64}`;

    resultPreview.src = dataUrl;
    resultPreview.style.display = 'block';
    resultPlaceholder.style.display = 'none';

    downloadBtn.href = dataUrl;
    downloadBtn.classList.remove('disabled');
    downloadBtn.setAttribute('aria-disabled', 'false');

    setError();
  } catch (error) {
    setError(error.message || 'Something went wrong during generation.');
  } finally {
    loadingState.classList.add('hidden');
    updateGenerateButtonState();
  }
});

resetBtn.addEventListener('click', () => {
  form.reset();
  setError();

  [referencePreview, portraitPreview, resultPreview].forEach((img) => {
    img.removeAttribute('src');
    img.style.display = 'none';
  });

  resultPlaceholder.style.display = 'block';

  downloadBtn.href = '#';
  downloadBtn.classList.add('disabled');
  downloadBtn.setAttribute('aria-disabled', 'true');

  loadingState.classList.add('hidden');
  updateGenerateButtonState();
});

updateGenerateButtonState();

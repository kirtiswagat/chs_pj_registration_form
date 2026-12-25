(function () {
  const cfg = window.APP_CONFIG;
  const $ = (id) => document.getElementById(id);

  const form = $('regForm');
  const submitBtn = $('submitBtn');
  const formError = $('formError');
  const photoInput = $('photo');
  const photoPreview = $('photoPreview');

  const MAX_INPUT_PHOTO_BYTES = 10 * 1024 * 1024;
  const PHOTO_MAX_DIMENSION = 800;
  let photoData = null;

  function fillSelect(select, values) {
    values.forEach((v) => {
      const opt = document.createElement('option');
      opt.value = v;
      opt.textContent = v;
      select.appendChild(opt);
    });
  }

  function init() {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let y = currentYear; y >= cfg.FIRST_BATCH_YEAR; y--) years.push(String(y));
    fillSelect($('batchYear'), years);
    fillSelect($('section'), cfg.SECTIONS);
    fillSelect($('tshirtSize'), cfg.TSHIRT_SIZES);

    const food = $('foodChoices');
    cfg.FOOD_OPTIONS.forEach((f, i) => {
      const label = document.createElement('label');
      label.className = 'radio';
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'food';
      input.value = f;
      input.required = true;
      if (i === 0) input.id = 'food';
      label.append(input, ' ' + f);
      food.appendChild(label);
    });

    const meta = [];
    if (cfg.EVENT_DATE) {
      const d = new Date(cfg.EVENT_DATE + 'T00:00:00');
      if (!isNaN(d)) meta.push(d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
    }
    if (cfg.EVENT_VENUE) meta.push(cfg.EVENT_VENUE);
    if (meta.length) {
      $('eventMeta').textContent = meta.join(' · ');
      $('eventMeta').hidden = false;
    }

    if (!cfg.REGISTRATION_OPEN) {
      $('closedNotice').hidden = false;
      $('formCard').hidden = true;
    }
  }

  function showError(msg) {
    formError.textContent = msg;
    formError.hidden = false;
    formError.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function resizeImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, PHOTO_MAX_DIMENSION / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Could not read the image. Please choose a JPG or PNG photo.'));
      };
      img.src = url;
    });
  }

  photoInput.addEventListener('change', async () => {
    photoData = null;
    photoPreview.hidden = true;
    formError.hidden = true;
    const file = photoInput.files[0];
    if (!file) return;

    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      photoInput.value = '';
      return showError('Please choose a JPG, PNG or WEBP image.');
    }
    if (file.size > MAX_INPUT_PHOTO_BYTES) {
      photoInput.value = '';
      return showError('Photo is too large. Please choose an image under 10 MB.');
    }
    try {
      const dataUrl = await resizeImage(file);
      photoData = {
        name: file.name.replace(/\.[^.]+$/, '') + '.jpg',
        mimeType: 'image/jpeg',
        data: dataUrl.split(',')[1],
      };
      photoPreview.src = dataUrl;
      photoPreview.hidden = false;
    } catch (err) {
      photoInput.value = '';
      showError(err.message);
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    formError.hidden = true;

    if (!cfg.APPS_SCRIPT_URL) {
      return showError('Registration backend is not configured yet. Please try again later.');
    }
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const fd = new FormData(form);
    const payload = {
      website: fd.get('website'),
      fullName: fd.get('fullName').trim(),
      nickName: fd.get('nickName').trim(),
      batchYear: fd.get('batchYear'),
      section: fd.get('section'),
      whatsapp: fd.get('whatsapp').trim(),
      email: fd.get('email').trim(),
      address: fd.get('address').trim(),
      food: fd.get('food'),
      tshirtSize: fd.get('tshirtSize'),
      showPublic: $('showPublic').checked,
      photo: photoData,
    };

    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting…';

    try {
      // text/plain avoids a CORS preflight, which Apps Script does not support.
      const res = await fetch(cfg.APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (!result.ok) throw new Error(result.error || 'Registration failed. Please try again.');

      $('regId').textContent = result.registrationId;
      $('emailNote').textContent = result.emailSent
        ? `A confirmation email has been sent to ${payload.email}.`
        : 'Please note down your Registration ID for future reference.';
      $('formCard').hidden = true;
      $('successCard').hidden = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      form.reset();
      photoData = null;
      photoPreview.hidden = true;
    } catch (err) {
      showError(err instanceof SyntaxError || err instanceof TypeError
        ? 'Could not reach the server. Please check your internet connection and try again.'
        : err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Register';
    }
  });

  $('anotherBtn').addEventListener('click', () => {
    $('successCard').hidden = true;
    $('formCard').hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  init();
})();

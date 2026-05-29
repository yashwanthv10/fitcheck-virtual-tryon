/* =============================================
   FitCheck – Virtual Try-On App
   Main App Logic + AI Analysis via Claude API
   ============================================= */

// ---- STATE ----
const state = {
  personImageBase64: null,
  personImageDataURL: null,
  outfitImageBase64: null,
  outfitImageDataURL: null,
  outfitName: null,
  outfitDescription: null,
  currentStep: 1,
  activeTab: 'catalog',
  activeFilter: 'all',
  selectedCatalogId: null
};

// ---- DOM REFS ----
const $ = id => document.getElementById(id);
let panels = [];
let stepDots = [];

// ---- INIT ----
document.addEventListener('DOMContentLoaded', () => {
  panels = [null, $('panel-1'), $('panel-2'), $('panel-3')];
  stepDots = [null, $('step-dot-1'), $('step-dot-2'), $('step-dot-3')];
  renderOutfitGrid();
  bindEvents();
});

// ---- NAVIGATION ----
function goToStep(n) {
  panels.forEach((p, i) => { if (p) p.classList.toggle('hidden', i !== n); });
  stepDots.forEach((d, i) => {
    if (!d) return;
    d.classList.remove('active', 'done');
    if (i === n) d.classList.add('active');
    else if (i < n) d.classList.add('done');
  });
  // Step lines
  document.querySelectorAll('.step-line').forEach((l, i) => {
    l.classList.toggle('done', i < n - 1);
  });
  state.currentStep = n;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---- EVENT BINDING ----
function bindEvents() {
  // Person photo upload
  $('person-upload-zone').addEventListener('click', () => $('person-input').click());
  $('person-input').addEventListener('change', e => handleImageInput(e.target.files[0], 'person'));
  setupDragDrop($('person-upload-zone'), f => handleImageInput(f, 'person'));
  $('person-change').addEventListener('click', () => {
    $('person-input').click();
  });

  // Outfit upload
  $('outfit-upload-zone').addEventListener('click', () => $('outfit-input').click());
  $('outfit-input').addEventListener('change', e => handleImageInput(e.target.files[0], 'outfit'));
  setupDragDrop($('outfit-upload-zone'), f => handleImageInput(f, 'outfit'));
  $('outfit-change').addEventListener('click', () => {
    $('outfit-input').click();
  });

  // Step navigation
  $('go-to-step2').addEventListener('click', () => goToStep(2));
  $('go-to-step3').addEventListener('click', runTryOn);
  $('back-to-step1').addEventListener('click', () => goToStep(1));
  $('try-another').addEventListener('click', () => goToStep(2));
  $('start-over').addEventListener('click', () => {
    resetState();
    goToStep(1);
  });

  // Tabs
  document.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
      $('tab-' + tab).classList.remove('hidden');
      state.activeTab = tab;
      // Reset selected if switching tabs
      updateSelectedBar();
    });
  });

  // Filters
  document.querySelectorAll('.filter').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.activeFilter = btn.dataset.filter;
      state.selectedCatalogId = null;
      updateSelectedBar();
      renderOutfitGrid();
    });
  });
}

// ---- DRAG & DROP ----
function setupDragDrop(zone, callback) {
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
  zone.addEventListener('drop', e => {
    e.preventDefault();
    zone.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) callback(file);
    else showToast('Please drop an image file');
  });
}

// ---- IMAGE HANDLING ----
function handleImageInput(file, type) {
  if (!file) return;
  if (!file.type.startsWith('image/')) { showToast('Please select an image'); return; }
  if (file.size > 10 * 1024 * 1024) { showToast('Image too large (max 10MB)'); return; }

  const reader = new FileReader();
  reader.onload = e => {
    const dataURL = e.target.result;
    const base64 = dataURL.split(',')[1];

    if (type === 'person') {
      state.personImageDataURL = dataURL;
      state.personImageBase64 = base64;
      $('person-preview').src = dataURL;
      $('person-preview-wrap').classList.remove('hidden');
      $('person-upload-zone').classList.add('hidden');
      $('go-to-step2').disabled = false;
    } else {
      state.outfitImageDataURL = dataURL;
      state.outfitImageBase64 = base64;
      state.outfitName = file.name.replace(/\.[^.]+$/, '');
      state.outfitDescription = 'Custom uploaded outfit';
      state.selectedCatalogId = null;
      $('outfit-preview').src = dataURL;
      $('outfit-preview-wrap').classList.remove('hidden');
      $('outfit-upload-zone').classList.add('hidden');
      updateSelectedBar();
    }
  };
  reader.readAsDataURL(file);
}

// ---- OUTFIT GRID ----
function renderOutfitGrid() {
  const grid = $('outfit-grid');
  const filtered = state.activeFilter === 'all'
    ? OUTFITS
    : OUTFITS.filter(o => o.tag === state.activeFilter);

  grid.innerHTML = filtered.map(outfit => `
    <div class="outfit-card ${state.selectedCatalogId === outfit.id ? 'selected' : ''}"
         data-id="${outfit.id}">
      <img src="${outfit.image}" alt="${outfit.name}" loading="lazy" />
      <div class="outfit-card-info">
        <div class="outfit-card-name">${outfit.name}</div>
        <div class="outfit-card-tag">${outfit.tag}</div>
      </div>
      <div class="check">✓</div>
    </div>
  `).join('');

  grid.querySelectorAll('.outfit-card').forEach(card => {
    card.addEventListener('click', () => {
      const id = parseInt(card.dataset.id);
      const outfit = OUTFITS.find(o => o.id === id);
      state.selectedCatalogId = id;
      state.outfitName = outfit.name;
      state.outfitDescription = outfit.description;
      state.outfitImageDataURL = outfit.image;
      state.outfitImageBase64 = null; // URL-based, not base64
      renderOutfitGrid();
      updateSelectedBar();
    });
  });
}

function updateSelectedBar() {
  const hasSelection = (state.activeTab === 'catalog' && state.selectedCatalogId)
    || (state.activeTab === 'upload' && state.outfitImageBase64);
  $('selected-bar').classList.toggle('hidden', !hasSelection);
}

// ---- RESET ----
function resetState() {
  state.personImageBase64 = null;
  state.personImageDataURL = null;
  state.outfitImageBase64 = null;
  state.outfitImageDataURL = null;
  state.outfitName = null;
  state.outfitDescription = null;
  state.selectedCatalogId = null;

  $('person-preview-wrap').classList.add('hidden');
  $('person-upload-zone').classList.remove('hidden');
  $('outfit-preview-wrap').classList.add('hidden');
  $('outfit-upload-zone').classList.remove('hidden');
  $('go-to-step2').disabled = true;
  $('selected-bar').classList.add('hidden');
  $('person-input').value = '';
  $('outfit-input').value = '';
  renderOutfitGrid();
}

// ---- TRY-ON ENTRY ----
function runTryOn() {
  // Set result previews
  $('result-person').src = state.personImageDataURL;
  $('result-outfit').src = state.outfitImageDataURL;

  // Reset AI box
  $('ai-content').innerHTML = `<div class="loader"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div>`;
  $('score-row').classList.add('hidden');

  goToStep(3);
  analyzeWithAI();
}

// ---- AI ANALYSIS ----
async function analyzeWithAI() {
  try {
    const messages = buildMessages();
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: `You are FitCheck, a friendly and stylish AI fashion advisor. 
When given a photo of a person and an outfit, give a warm, specific, and helpful style analysis.
Always respond ONLY with valid JSON (no markdown, no backticks) in this exact shape:
{
  "analysis": "2-3 sentences of style analysis mentioning the outfit and person's look",
  "vibe": { "emoji": "🌟", "label": "Vibe", "value": "e.g. Chic & Confident" },
  "occasion": { "emoji": "📅", "label": "Best For", "value": "e.g. Date Night" },
  "tip": { "emoji": "💡", "label": "Style Tip", "value": "One quick actionable tip" }
}`,
        messages
      })
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error?.message || 'API error');
    }

    const data = await response.json();
    const raw = data.content.map(b => b.text || '').join('');
    const clean = raw.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);
    renderAIResult(parsed);

  } catch (err) {
    console.error('AI error:', err);
    // Graceful fallback
    renderAIResult({
      analysis: `This ${state.outfitName || 'outfit'} looks like a great choice! Style analysis is temporarily unavailable — but trust your instincts and wear what makes you feel confident.`,
      vibe: { emoji: '✨', label: 'Vibe', value: 'Stylish' },
      occasion: { emoji: '📅', label: 'Best For', value: 'Any occasion' },
      tip: { emoji: '💡', label: 'Style Tip', value: 'Confidence is your best accessory!' }
    });
  }
}

function buildMessages() {
  const content = [];

  // Person photo
  if (state.personImageBase64) {
    content.push({
      type: 'image',
      source: {
        type: 'base64',
        media_type: 'image/jpeg',
        data: state.personImageBase64
      }
    });
    content.push({ type: 'text', text: 'This is the person.' });
  }

  // Outfit (base64 from upload, or URL from catalog)
  if (state.outfitImageBase64) {
    content.push({
      type: 'image',
      source: {
        type: 'base64',
        media_type: 'image/jpeg',
        data: state.outfitImageBase64
      }
    });
  } else if (state.outfitImageDataURL) {
    content.push({
      type: 'text',
      text: `The outfit is: "${state.outfitName}" — ${state.outfitDescription || ''}`
    });
  }

  content.push({
    type: 'text',
    text: `Analyze how this outfit "${state.outfitName}" would look on this person. Give warm, specific style advice in JSON format as instructed.`
  });

  return [{ role: 'user', content }];
}

function renderAIResult(data) {
  $('ai-content').innerHTML = `<p>${data.analysis}</p>`;

  // Score cards
  const renderCard = (card) => `
    <div class="score-card">
      <span class="score-emoji">${card.emoji}</span>
      <div class="score-label">${card.label}</div>
      <div class="score-value">${card.value}</div>
    </div>`;

  $('score-vibe').outerHTML = renderCard(data.vibe);
  $('score-occasion').outerHTML = renderCard(data.occasion);
  $('score-tip').outerHTML = renderCard(data.tip);
  $('score-row').classList.remove('hidden');
}

// ---- TOAST ----
function showToast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.add('hidden'), 2800);
}

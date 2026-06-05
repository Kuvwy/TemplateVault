const SUPABASE_URL = "https://umfwvksnaqgtjvkgpgow.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_W9XISd-bgINvMvzqe6Xe3g_vBxyTa8p"; 

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let TEMPLATES = [];

function getUnlocked() {
  return JSON.parse(localStorage.getItem('unlockedComponents') || '[]');
}

function isUnlocked(templateId) {
  return getUnlocked().includes(templateId);
}

function unlockComponent(templateId) {
  const unlocked = getUnlocked();
  if (!unlocked.includes(templateId)) {
    unlocked.push(templateId);
    localStorage.setItem('unlockedComponents', JSON.stringify(unlocked));
  }
}

let state = {
  query: "",
  filter: "all",
  results: [],
};

const searchInput = document.getElementById("searchInput");
const templateGrid = document.getElementById("templateGrid");
const resultsCount = document.getElementById("resultsCount");
const emptyState = document.getElementById("emptyState");
const emptyTerm = document.getElementById("emptyTerm");
const filterBtns = document.querySelectorAll(".filter-btn");
const hamburger = document.getElementById("hamburger");
const mobileNav = document.getElementById("mobileNav");
const footerYear = document.getElementById("footerYear");
function runFilter() {
  const q = state.query.trim().toLowerCase();
  const f = state.filter;

  state.results = TEMPLATES.filter((t) => {
    const categoryMatch = f === "all" || t.category === f;
    const searchMatch =
      q === "" ||
      t.title.toLowerCase().includes(q) ||
      (t.description && t.description.toLowerCase().includes(q)) ||
      t.category.toLowerCase().includes(q) ||
      (t.tags && t.tags.some((tag) => tag.toLowerCase().includes(q)));
    return categoryMatch && searchMatch;
  });

  renderGrid();
}

function buildCard(template) {
  const isFree = template.tier !== 'pro';
  const isPaid = template.tier === 'pro';
  const unlocked = isUnlocked(template.id);
  const canAccess = isFree || unlocked;

  const card = document.createElement("div");
  card.className = "template-card" + (isPaid ? ' paid' : '');

  const idx = state.results.indexOf(template);
  card.style.animationDelay = `${idx * 40}ms`;

  const tagMarkup = template.tags && Array.isArray(template.tags)
    ? template.tags.map((t) => `<span class="card-tag">${t}</span>`).join("")
    : "";

  const accent = template.accent || '#0066ff';
  const priceBadge = isPaid 
    ? `<span class="card-tag price-tag">$${template.price}</span>`
    : `<span class="card-tag free-tag">Free</span>`;
  const ownedBadge = (isPaid && unlocked) ? '<span class="owned-badge">OWNED</span>' : '';
  let actionButtons = '';
  if (canAccess) {
    actionButtons = `
      <button class="action-btn preview-btn" data-id="${template.id}" title="Preview">👁</button>
      <button class="action-btn copy-btn" data-id="${template.id}" title="Copy Code">📋</button>
      <button class="action-btn edit-btn" data-id="${template.id}" title="Edit">✎</button>
      <button class="action-btn delete-btn" data-id="${template.id}" title="Delete">🗑</button>
    `;
  } else {
    actionButtons = `
      <button class="action-btn buy-btn" data-id="${template.id}" title="Buy $${template.price}">💳</button>
      <button class="action-btn edit-btn" data-id="${template.id}" title="Edit">✎</button>
      <button class="action-btn delete-btn" data-id="${template.id}" title="Delete">🗑</button>
    `;
  }

  card.innerHTML = `
    <div class="card-image" style="background: linear-gradient(135deg, ${accent}15, ${accent}08); display: flex; align-items: center; justify-content: center; position: relative;">
      <span style="font-family: 'DM Mono', monospace; font-size: 0.75rem; color: ${accent}; font-weight: 500; text-transform: uppercase; letter-spacing: 0.1em;">// ${template.category}</span>
      ${isPaid && !unlocked ? '<span class="paid-badge">PRO</span>' : ''}
      ${ownedBadge}
      <div class="card-actions">
        ${actionButtons}
      </div>
    </div>
    <div class="card-body">
      <div class="card-meta">
        ${priceBadge}
        ${tagMarkup}
      </div>
      <h2 class="card-title">${template.title}</h2>
      <p class="card-description">${template.description || ''}</p>
    </div>
  `;

  if (canAccess) {
    card.querySelector('.preview-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      openPreview(template.id);
    });
    card.querySelector('.copy-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      copyCode(template.id);
    });
  } else {
    card.querySelector('.buy-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      buyComponent(template);
    });
  }
  
  card.querySelector('.edit-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    openEditor(template.id);
  });
  
  card.querySelector('.delete-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    deleteTemplate(template.id);
  });

  return card;
}

function renderGrid() {
  templateGrid.innerHTML = "";
  const count = state.results.length;
  resultsCount.innerHTML = `Showing <strong>${count}</strong> template${count !== 1 ? "s" : ""}`;

  if (count === 0) {
    emptyState.hidden = false;
    if (emptyTerm) {
      emptyTerm.textContent = state.query ? `"${state.query}"` : `in "${state.filter}"`;
    }
  } else {
    emptyState.hidden = true;
    const fragment = document.createDocumentFragment();
    state.results.forEach((template) => {
      fragment.appendChild(buildCard(template));
    });
    templateGrid.appendChild(fragment);
  }
}
searchInput.addEventListener("input", (e) => {
  state.query = e.target.value;
  runFilter();
});

searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    searchInput.value = "";
    state.query = "";
    runFilter();
    searchInput.blur();
  }
});

filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.filter = btn.dataset.filter;
    runFilter();
  });
});

hamburger.addEventListener("click", () => {
  hamburger.classList.toggle("open");
  mobileNav.classList.toggle("open");
});

mobileNav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    hamburger.classList.remove("open");
    mobileNav.classList.remove("open");
  });
});

function buyComponent(template) {
  if (!template.stripe_link) {
    showToast('Coming soon!');
    return;
  }
  localStorage.setItem('pendingPurchase', template.id);
  window.open(template.stripe_link, '_blank');
  showToast('Opening checkout...');
}

async function copyCode(templateId) {
  const template = TEMPLATES.find(t => t.id === templateId);
  if (!template) return;

  const code = `<!-- ${template.title} -->
${template.html_content || ''}

<style>
${template.css_content || ''}
</style>

<script>
${template.js_content || ''}
<\/script>`;

  try {
    await navigator.clipboard.writeText(code);
    showToast('Code copied to clipboard!');
  } catch (err) {
    const textarea = document.createElement('textarea');
    textarea.value = code;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    showToast('Code copied to clipboard!');
  }
}

function showToast(message) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  document.body.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 2000);
}
async function openPreview(templateId) {
  const modal = document.getElementById('previewModal');
  const iframe = document.getElementById('previewIframe');
  const loading = document.getElementById('previewLoading');
  const errorDiv = document.getElementById('previewError');
  
  if (!modal || !iframe) return;

  modal.hidden = false;
  document.body.style.overflow = 'hidden';
  if (loading) loading.hidden = false;
  if (errorDiv) errorDiv.hidden = true;

  try {
    const { data, error } = await supabaseClient
      .from('templates')
      .select('html_content, css_content, js_content, title')
      .eq('id', templateId)
      .single();

    if (error) throw error;
    if (!data) throw new Error('Template not found');

    const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
    
    const html = stripDocumentWrapper(data.html_content || '');
    const css = data.css_content || '';
    const js = data.js_content || '';
    const title = escapeHtml(data.title || 'Preview');

    iframeDoc.open();
    iframeDoc.write(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<style>*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:24px;background:#fff;color:#050505;line-height:1.6}${css}</style>
</head>
<body>${html}<script>(function(){document.addEventListener('DOMContentLoaded',function(){try{${js}}catch(e){console.error(e);var d=document.createElement('div');d.style.cssText='color:#e11d48;padding:16px;margin-top:16px;background:#fef2f2;border-radius:8px;font-family:monospace;font-size:13px;';d.textContent='JS Error: '+e.message;document.body.appendChild(d);}});})();<\/script></body>
</html>`);
    iframeDoc.close();

    if (loading) loading.hidden = true;

  } catch (err) {
    console.error('Preview failed:', err);
    if (loading) loading.hidden = true;
    if (errorDiv) {
      errorDiv.hidden = false;
      errorDiv.textContent = err.message;
    }
  }
}

function closePreview() {
  const modal = document.getElementById('previewModal');
  const iframe = document.getElementById('previewIframe');
  if (modal) { modal.hidden = true; document.body.style.overflow = ''; }
  if (iframe) iframe.src = 'about:blank';
}

function stripDocumentWrapper(html) {
  if (!html) return '';
  let cleaned = html.replace(/<!DOCTYPE[^>]*>/i, '');
  const bodyMatch = cleaned.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  if (bodyMatch) cleaned = bodyMatch[1];
  cleaned = cleaned.replace(/<\/?html[^>]*>/gi, '').replace(/<\/?head[^>]*>[\s\S]*?<\/head>/gi, '').replace(/<\/?body[^>]*>/gi, '');
  return cleaned.trim();
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

document.getElementById('previewClose')?.addEventListener('click', closePreview);
document.getElementById('previewBackdrop')?.addEventListener('click', closePreview);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const modal = document.getElementById('previewModal');
    if (modal && !modal.hidden) closePreview();
  }
});
let currentEditId = null;
let livePreviewTimer = null;

function openEditor(templateId = null) {
  const modal = document.getElementById('editorModal');
  const title = document.getElementById('editorTitle');
  
  if (!modal) return;

  currentEditId = templateId;
  modal.hidden = false;
  document.body.style.overflow = 'hidden';
  
  if (title) title.textContent = templateId ? 'Edit Component' : 'New Component';
  switchTab('meta');

  if (templateId) {
    const template = TEMPLATES.find(t => t.id === templateId);
    if (template) populateEditorForm(template);
  } else {
    clearEditorForm();
  }

  startLivePreview();
}

function closeEditor() {
  const modal = document.getElementById('editorModal');
  if (modal) { modal.hidden = true; document.body.style.overflow = ''; }
  currentEditId = null;
  stopLivePreview();
}

function populateEditorForm(template) {
  document.getElementById('editTitle').value = template.title || '';
  document.getElementById('editDescription').value = template.description || '';
  document.getElementById('editCategory').value = template.category || '';
  document.getElementById('editPrice').value = template.price || 0;
  document.getElementById('editTags').value = (template.tags || []).join(', ');
  document.getElementById('editAccent').value = template.accent || '#0066ff';
  document.getElementById('editHtml').value = template.html_content || '';
  document.getElementById('editCss').value = template.css_content || '';
  document.getElementById('editJs').value = template.js_content || '';
}

function clearEditorForm() {
  document.getElementById('editTitle').value = '';
  document.getElementById('editDescription').value = '';
  document.getElementById('editCategory').value = '';
  document.getElementById('editPrice').value = 0;
  document.getElementById('editTags').value = '';
  document.getElementById('editAccent').value = '#0066ff';
  document.getElementById('editHtml').value = '';
  document.getElementById('editCss').value = '';
  document.getElementById('editJs').value = '';
}

function getEditorFormData() {
  const tagsStr = document.getElementById('editTags').value;
  const price = parseFloat(document.getElementById('editPrice').value) || 0;
  return {
    title: document.getElementById('editTitle').value.trim(),
    description: document.getElementById('editDescription').value.trim(),
    category: document.getElementById('editCategory').value.trim().toLowerCase(),
    price: price,
    tags: tagsStr ? tagsStr.split(',').map(t => t.trim()).filter(t => t) : [],
    accent: document.getElementById('editAccent').value.trim() || '#0066ff',
    html_content: document.getElementById('editHtml').value,
    css_content: document.getElementById('editCss').value,
    js_content: document.getElementById('editJs').value,
    url: '#',
    tier: price > 0 ? 'pro' : 'free',
    stripe_link: ''
  };
}
function startLivePreview() {
  const htmlField = document.getElementById('editHtml');
  const cssField = document.getElementById('editCss');
  const jsField = document.getElementById('editJs');
  
  if (!htmlField && !cssField && !jsField) return;

  const updatePreview = () => {
    clearTimeout(livePreviewTimer);
    livePreviewTimer = setTimeout(() => renderLivePreview(), 400);
  };

  htmlField?.addEventListener('input', updatePreview);
  cssField?.addEventListener('input', updatePreview);
  jsField?.addEventListener('input', updatePreview);

  renderLivePreview();
}

function stopLivePreview() {
  clearTimeout(livePreviewTimer);
}

function renderLivePreview() {
  const iframe = document.getElementById('livePreviewIframe');
  if (!iframe) return;

  const html = document.getElementById('editHtml')?.value || '';
  const css = document.getElementById('editCss')?.value || '';
  const js = document.getElementById('editJs')?.value || '';

  const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
  
  iframeDoc.open();
  iframeDoc.write(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Live Preview</title>
<style>*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:24px;background:#fff;color:#050505;line-height:1.6}${css}</style>
</head>
<body>${html}<script>(function(){document.addEventListener('DOMContentLoaded',function(){try{${js}}catch(e){console.error(e);var d=document.createElement('div');d.style.cssText='color:#e11d48;padding:16px;margin-top:16px;background:#fef2f2;border-radius:8px;font-family:monospace;font-size:13px;';d.textContent='JS Error: '+e.message;document.body.appendChild(d);}});})();<\/script></body>
</html>`);
  iframeDoc.close();
}

async function saveTemplate(e) {
  e.preventDefault();
  const saveBtn = document.getElementById('saveBtn');
  const originalText = saveBtn?.textContent;
  
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving...';
  }

  try {
    const data = getEditorFormData();
    
    if (!data.title) throw new Error('Title is required');
    if (!data.category) throw new Error('Category is required');

    let result;
    
    if (currentEditId) {
      result = await supabaseClient
        .from('templates')
        .update(data)
        .eq('id', currentEditId)
        .select();
    } else {
      result = await supabaseClient
        .from('templates')
        .insert([data])
        .select();
    }

    if (result.error) throw result.error;

    await refreshTemplates();
    closeEditor();

  } catch (err) {
    console.error('Save failed:', err);
    alert('Save failed: ' + err.message);
  } finally {
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = originalText;
    }
  }
}

async function deleteTemplate(templateId) {
  const template = TEMPLATES.find(t => t.id === templateId);
  if (!confirm(`Delete "${template?.title || 'this component'}"? This cannot be undone.`)) return;

  try {
    const { error } = await supabaseClient
      .from('templates')
      .delete()
      .eq('id', templateId);

    if (error) throw error;
    await refreshTemplates();
  } catch (err) {
    console.error('Delete failed:', err);
    alert('Delete failed: ' + err.message);
  }
}

async function refreshTemplates() {
  try {
    const { data, error } = await supabaseClient.from('templates').select('*');
    if (error) throw error;
    TEMPLATES = data || [];
    runFilter();
  } catch (err) {
    console.error('Refresh failed:', err);
  }
}
function switchTab(tabName) {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  document.querySelectorAll('.tab-panel').forEach(panel => {
    panel.classList.toggle('active', panel.dataset.panel === tabName);
  });
  
  const livePreview = document.getElementById('livePreviewPanel');
  if (livePreview) {
    livePreview.hidden = tabName === 'meta';
  }
}

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

document.getElementById('editorClose')?.addEventListener('click', closeEditor);
document.getElementById('editorBackdrop')?.addEventListener('click', closeEditor);
document.getElementById('editorForm')?.addEventListener('submit', saveTemplate);
document.getElementById('cancelBtn')?.addEventListener('click', closeEditor);
document.getElementById('addComponentBtn')?.addEventListener('click', () => openEditor());
document.getElementById('addComponentBtnMobile')?.addEventListener('click', () => {
  hamburger.classList.remove('open');
  mobileNav.classList.remove('open');
  openEditor();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const editorModal = document.getElementById('editorModal');
    if (editorModal && !editorModal.hidden) closeEditor();
  }
});

document.getElementById('darkModeToggle')?.addEventListener('click', () => {
  document.body.classList.toggle('dark-mode');
  const btn = document.getElementById('darkModeToggle');
  btn.textContent = document.body.classList.contains('dark-mode') ? '☀️' : '🌙';
});

const pendingId = localStorage.getItem('pendingPurchase');
const urlParams = new URLSearchParams(window.location.search);

if (urlParams.get('purchase') === 'success' && pendingId) {
  unlockComponent(pendingId);
  localStorage.removeItem('pendingPurchase');
  showToast('Purchase successful! Component unlocked.');
  window.history.replaceState({}, document.title, window.location.pathname);
}

async function initializeApp() {
  if (typeof footerYear !== 'undefined' && footerYear) {
    footerYear.textContent = new Date().getFullYear();
  }

  try {
    resultsCount.innerHTML = `Connecting to cloud vault...`;

    const { data, error } = await supabaseClient
      .from("templates")
      .select("*");

    if (error) throw error;

    TEMPLATES = data || [];
    runFilter();

  } catch (err) {
    console.error("Supabase connection failed:", err);
    resultsCount.innerHTML = `Offline mode — showing <strong>0</strong> templates`;
    renderGrid();
  }
}

initializeApp();

import { APP_STORAGE_KEY, DEFAULT_STATE, SAMPLE_DATA, TEMPLATE_CONFIG, TEMPLATE_ORDER } from './config.js';
import { canvasToBlob, debounce, deepClone, downloadBlob, sanitizeFileName } from './utils.js';
import { renderTemplatePages } from './renderer.js';

const state = loadState();
let latestPages = [];
let isRendering = false;

const templateSwitcher = document.getElementById('templateSwitcher');
const formContainer = document.getElementById('templateFormContainer');
const previewGrid = document.getElementById('previewGrid');
const pageInfo = document.getElementById('pageInfo');
const exportFormat = document.getElementById('exportFormat');
const filePrefixInput = document.getElementById('filePrefix');
const renderBtn = document.getElementById('renderBtn');
const downloadAllBtn = document.getElementById('downloadAllBtn');
const resetAllBtn = document.getElementById('resetAllBtn');
const fillSampleBtn = document.getElementById('fillSampleBtn');
const rowActionsTemplate = document.getElementById('rowActionsTemplate');

init();

function loadState() {
  try {
    const saved = localStorage.getItem(APP_STORAGE_KEY);
    if (!saved) return deepClone(DEFAULT_STATE);
    return mergeState(DEFAULT_STATE, JSON.parse(saved));
  } catch {
    return deepClone(DEFAULT_STATE);
  }
}

function mergeState(base, saved) {
  const result = deepClone(base);
  for (const key of Object.keys(result)) {
    if (saved[key] === undefined) continue;
    if (Array.isArray(result[key])) {
      result[key] = saved[key];
    } else if (typeof result[key] === 'object' && result[key] !== null) {
      result[key] = { ...result[key], ...saved[key] };
    } else {
      result[key] = saved[key];
    }
  }
  return result;
}

function persistState() {
  localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(state));
}

function init() {
  exportFormat.value = state.exportFormat;
  filePrefixInput.value = state.filePrefix;

  exportFormat.addEventListener('change', () => {
    state.exportFormat = exportFormat.value;
    persistState();
  });
  filePrefixInput.addEventListener('input', () => {
    state.filePrefix = filePrefixInput.value;
    persistState();
  });

  renderBtn.addEventListener('click', renderPreview);
  downloadAllBtn.addEventListener('click', downloadAllPages);
  resetAllBtn.addEventListener('click', resetAll);
  fillSampleBtn.addEventListener('click', fillSampleData);

  renderTemplateCards();
  renderTemplateForm();
  maybeRegisterServiceWorker();
  waitForFonts().then(renderPreview);
}

function waitForFonts() {
  if (document.fonts?.ready) return document.fonts.ready;
  return Promise.resolve();
}

function renderTemplateCards() {
  templateSwitcher.innerHTML = '';
  TEMPLATE_ORDER.forEach((templateId) => {
    const config = TEMPLATE_CONFIG[templateId];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `template-card ${state.activeTemplate === templateId ? 'active' : ''}`;
    button.innerHTML = `<strong>${config.label}</strong><span>${config.description}</span>`;
    button.addEventListener('click', () => {
      state.activeTemplate = templateId;
      persistState();
      renderTemplateCards();
      renderTemplateForm();
      renderPreview();
    });
    templateSwitcher.appendChild(button);
  });
}

function renderTemplateForm() {
  const templateId = state.activeTemplate;
  const config = TEMPLATE_CONFIG[templateId];
  const templateState = state[templateId];
  formContainer.innerHTML = '';

  const wrapper = document.createElement('div');
  wrapper.innerHTML = `<p class="capacity-text">ظرفیت هر صفحه در قالب «${config.label}»: ${config.pageSize} آیتم</p>`;

  if (templateId === 'discounts') {
    wrapper.appendChild(buildDiscountFields(templateState));
  } else {
    wrapper.appendChild(buildValidityFields(templateState));
  }
  wrapper.appendChild(buildItemsEditor(templateId, templateState));

  formContainer.appendChild(wrapper);
  attachFormListeners();
}

function buildValidityFields(templateState) {
  const fieldset = document.createElement('fieldset');
  fieldset.innerHTML = `
    <legend>اعتبار قیمت‌ها</legend>
    <div class="field-group">
      <label>
        <span>متن یا تاریخ تکی (پیشنهادی)</span>
        <input data-field="validitySingle" type="text" value="${escapeHtml(templateState.validitySingle || '')}" placeholder="مثلاً 1405/09/07 یا فقط تا امروز مهلت هست" />
      </label>
      <div class="capacity-text">اگر این فیلد را پر کنی، اولویت با همین است. اگر تاریخِ تکی بنویسی، متن «اعتبار قیمت ها: تا ...» خودکار ساخته می‌شود.</div>
    </div>
    <div class="field-group compact-grid">
      <label>
        <span>از تاریخ</span>
        <input data-field="validFrom" type="text" value="${escapeHtml(templateState.validFrom || '')}" placeholder="مثلاً 1405/09/05" />
      </label>
      <label>
        <span>تا تاریخ</span>
        <input data-field="validTo" type="text" value="${escapeHtml(templateState.validTo || '')}" placeholder="مثلاً 1405/09/07" />
      </label>
    </div>
    <div class="field-group">
      <label>
        <span>متن سفارشی اعتبار (اختیاری)</span>
        <input data-field="customValidityText" type="text" value="${escapeHtml(templateState.customValidityText || '')}" placeholder="اگر خواستی متن آماده بنویسی، اینجا وارد کن" />
      </label>
    </div>
  `;
  return fieldset;
}

function buildDiscountFields(templateState) {
  const fieldset = document.createElement('fieldset');
  fieldset.innerHTML = `
    <legend>تنظیمات عنوان</legend>
    <div class="field-group">
      <label>
        <span>عنوان اصلی بنر</span>
        <input data-field="title" type="text" value="${escapeHtml(templateState.title || '')}" placeholder="مثلاً تخفیف ویژه تا روز شنبه" />
      </label>
    </div>
  `;
  return fieldset;
}

function buildItemsEditor(templateId, templateState) {
  const container = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = 'محصولات';
  container.appendChild(legend);

  const header = document.createElement('div');
  header.className = 'item-list-header';
  header.innerHTML = `
    <div>
      <div class="legend-title">لیست آیتم‌ها</div>
      <div class="capacity-text">در صورت زیاد شدن، برنامه خودش صفحه جدید می‌سازد.</div>
    </div>
    <div class="toolbar">
      <button type="button" class="button button-ghost button-small" data-add-row>افزودن آیتم</button>
      <button type="button" class="button button-ghost button-small" data-clear-rows>پاک‌کردن لیست</button>
    </div>
  `;
  container.appendChild(header);

  const list = document.createElement('div');
  list.className = 'item-editor-list';
  list.dataset.rowsList = 'true';
  list.dataset.templateId = templateId;

  const items = templateState.items?.length ? templateState.items : [createEmptyItem(templateId)];
  items.forEach((item, index) => list.appendChild(buildItemCard(templateId, item, index)));
  container.appendChild(list);
  return container;
}

function buildItemCard(templateId, item, index) {
  const card = document.createElement('div');
  card.className = 'item-form';
  card.dataset.rowIndex = String(index);

  if (templateId === 'discounts') {
    card.innerHTML = `
      <div class="item-form-grid four">
        <label>
          <span>دسته</span>
          <select data-row-field="category">
            <option value="cow" ${item.category === 'cow' ? 'selected' : ''}>گوشت</option>
            <option value="chicken" ${item.category === 'chicken' ? 'selected' : ''}>مرغ</option>
          </select>
        </label>
        <label>
          <span>محصول</span>
          <input data-row-field="name" type="text" value="${escapeHtml(item.name || '')}" placeholder="نام محصول" />
        </label>
        <label>
          <span>قیمت اصلی</span>
          <input data-row-field="originalPrice" type="text" value="${escapeHtml(item.originalPrice || '')}" placeholder="مثلاً 290000" />
        </label>
        <label>
          <span>قیمت ویژه</span>
          <input data-row-field="specialPrice" type="text" value="${escapeHtml(item.specialPrice || '')}" placeholder="مثلاً 280000" />
        </label>
      </div>
    `;
  } else {
    card.innerHTML = `
      <div class="item-form-grid two">
        <label>
          <span>محصول</span>
          <input data-row-field="name" type="text" value="${escapeHtml(item.name || '')}" placeholder="نام محصول" />
        </label>
        <label>
          <span>قیمت</span>
          <input data-row-field="price" type="text" value="${escapeHtml(item.price || '')}" placeholder="مثلاً 300000" />
        </label>
      </div>
    `;
  }

  const actions = rowActionsTemplate.content.firstElementChild.cloneNode(true);
  card.appendChild(actions);
  return card;
}

function attachFormListeners() {
  const debouncedPersistAndPreview = debounce(() => {
    persistState();
    renderPreview();
  }, 180);

  formContainer.querySelectorAll('[data-field]').forEach((input) => {
    input.addEventListener('input', () => {
      state[state.activeTemplate][input.dataset.field] = input.value;
      debouncedPersistAndPreview();
    });
  });

  const rowsList = formContainer.querySelector('[data-rows-list]');
  if (rowsList) {
    rowsList.addEventListener('input', (event) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) return;
      const rowCard = target.closest('.item-form');
      if (!rowCard) return;
      const rowIndex = Number(rowCard.dataset.rowIndex);
      const field = target.dataset.rowField;
      state[state.activeTemplate].items[rowIndex][field] = target.value;
      debouncedPersistAndPreview();
    });

    rowsList.addEventListener('click', (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      const rowCard = target.closest('.item-form');
      const index = rowCard ? Number(rowCard.dataset.rowIndex) : -1;

      if (target.closest('.remove-row')) {
        state[state.activeTemplate].items.splice(index, 1);
        if (!state[state.activeTemplate].items.length) {
          state[state.activeTemplate].items.push(createEmptyItem(state.activeTemplate));
        }
        persistState();
        renderTemplateForm();
        renderPreview();
      }
      if (target.closest('.move-up') && index > 0) {
        swapRows(index, index - 1);
      }
      if (target.closest('.move-down') && index < state[state.activeTemplate].items.length - 1) {
        swapRows(index, index + 1);
      }
    });
  }

  formContainer.querySelector('[data-add-row]')?.addEventListener('click', () => {
    state[state.activeTemplate].items.push(createEmptyItem(state.activeTemplate));
    persistState();
    renderTemplateForm();
  });
  formContainer.querySelector('[data-clear-rows]')?.addEventListener('click', () => {
    state[state.activeTemplate].items = [createEmptyItem(state.activeTemplate)];
    persistState();
    renderTemplateForm();
    renderPreview();
  });
}

function swapRows(sourceIndex, targetIndex) {
  const items = state[state.activeTemplate].items;
  [items[sourceIndex], items[targetIndex]] = [items[targetIndex], items[sourceIndex]];
  persistState();
  renderTemplateForm();
  renderPreview();
}

function createEmptyItem(templateId) {
  if (templateId === 'discounts') {
    return { category: 'cow', name: '', originalPrice: '', specialPrice: '' };
  }
  return { name: '', price: '' };
}

async function renderPreview() {
  if (isRendering) return;
  isRendering = true;
  renderBtn.disabled = true;
  renderBtn.textContent = 'در حال ساخت...';
  try {
    latestPages = await renderTemplatePages(state.activeTemplate, state[state.activeTemplate]);
    renderPreviewCards(latestPages);
    const itemsCount = state[state.activeTemplate].items.filter((item) => Object.values(item).some((value) => String(value || '').trim())).length;
    pageInfo.textContent = `${itemsCount || 0} آیتم در ${latestPages.length} صفحه برای قالب «${TEMPLATE_CONFIG[state.activeTemplate].label}» ساخته شد.`;
  } catch (error) {
    console.error(error);
    pageInfo.textContent = 'ساخت پیش‌نمایش با خطا مواجه شد.';
    previewGrid.innerHTML = `<div class="empty-card"><strong>خطا</strong><p>${escapeHtml(error.message || 'خطای ناشناخته')}</p></div>`;
  } finally {
    isRendering = false;
    renderBtn.disabled = false;
    renderBtn.textContent = 'ساخت پیش‌نمایش';
  }
}

function renderPreviewCards(canvases) {
  previewGrid.classList.remove('empty-state');
  previewGrid.innerHTML = '';

  canvases.forEach((canvas, index) => {
    const card = document.createElement('article');
    card.className = 'preview-card';
    const frame = document.createElement('div');
    frame.className = 'canvas-frame';
    frame.appendChild(canvas);

    const downloadPng = document.createElement('button');
    downloadPng.className = 'button button-ghost button-small';
    downloadPng.textContent = 'دانلود همین صفحه';
    downloadPng.addEventListener('click', () => downloadCanvas(canvas, index));

    card.innerHTML = `
      <div class="preview-header">
        <div class="preview-meta">
          <strong>صفحه ${index + 1}</strong>
          <span class="muted small-text">${TEMPLATE_CONFIG[state.activeTemplate].label}</span>
        </div>
      </div>
    `;

    const actions = document.createElement('div');
    actions.className = 'preview-actions';
    actions.appendChild(downloadPng);
    card.querySelector('.preview-header').appendChild(actions);
    card.appendChild(frame);
    previewGrid.appendChild(card);
  });
}

async function downloadCanvas(canvas, index) {
  const ext = state.exportFormat === 'jpeg' ? 'jpg' : 'png';
  const mime = state.exportFormat === 'jpeg' ? 'image/jpeg' : 'image/png';
  const prefix = sanitizeFileName(state.filePrefix || TEMPLATE_CONFIG[state.activeTemplate].filePrefix);
  const blob = await canvasToBlob(canvas, mime, 0.98);
  downloadBlob(blob, `${prefix}-${index + 1}.${ext}`);
}

async function downloadAllPages() {
  if (!latestPages.length) {
    await renderPreview();
  }
  if (!latestPages.length) return;
  for (let i = 0; i < latestPages.length; i += 1) {
    await downloadCanvas(latestPages[i], i);
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
}

function resetAll() {
  if (!window.confirm('همه اطلاعات فرم پاک شود؟')) return;
  const fresh = deepClone(DEFAULT_STATE);
  Object.keys(fresh).forEach((key) => {
    state[key] = fresh[key];
  });
  exportFormat.value = state.exportFormat;
  filePrefixInput.value = state.filePrefix;
  persistState();
  renderTemplateCards();
  renderTemplateForm();
  renderPreview();
}

function fillSampleData() {
  const active = state.activeTemplate;
  state[active] = deepClone(SAMPLE_DATA[active]);
  if (!state.filePrefix) {
    state.filePrefix = TEMPLATE_CONFIG[active].filePrefix;
    filePrefixInput.value = state.filePrefix;
  }
  persistState();
  renderTemplateForm();
  renderPreview();
}

function maybeRegisterServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./service-worker.js').catch(() => {}));
  }
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

import { CANVAS_SIZE, TEMPLATE_CONFIG } from './config.js';
import { buildValidityText, chunkArray, formatPrice } from './utils.js';

const BACKGROUND_CACHE = new Map();
const ICON_CACHE = new Map();

function loadImage(src) {
  if (BACKGROUND_CACHE.has(src)) return BACKGROUND_CACHE.get(src);
  const promise = new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`خطا در بارگذاری تصویر: ${src}`));
    image.src = src;
  });
  BACKGROUND_CACHE.set(src, promise);
  return promise;
}

function roundRectPath(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function fillRoundRect(ctx, x, y, width, height, radius, color) {
  roundRectPath(ctx, x, y, width, height, radius);
  ctx.fillStyle = color;
  ctx.fill();
}

function strokeRoundRect(ctx, x, y, width, height, radius, color, lineWidth = 1) {
  roundRectPath(ctx, x, y, width, height, radius);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function setTextStyle(ctx, { fontSize, fontFamily = 'Vazirmatn', weight = 700, color = '#111', align = 'right', baseline = 'middle' }) {
  ctx.font = `${weight} ${fontSize}px ${fontFamily}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.direction = 'rtl';
}

function fitText(ctx, text, { maxWidth, startSize, minSize = 16, fontFamily = 'Vazirmatn', weight = 700 }) {
  let size = startSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxWidth) return size;
    size -= 1;
  }
  return minSize;
}

function drawCenteredText(ctx, text, x, y, options) {
  if (!text) return;
  const fontSize = fitText(ctx, text, {
    maxWidth: options.maxWidth ?? 9999,
    startSize: options.fontSize,
    minSize: options.minSize ?? Math.max(14, options.fontSize - 12),
    fontFamily: options.fontFamily,
    weight: options.weight,
  });
  if (options.shadow) {
    ctx.save();
    ctx.shadowColor = options.shadow.color ?? 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = options.shadow.blur ?? 6;
    ctx.shadowOffsetX = options.shadow.offsetX ?? 0;
    ctx.shadowOffsetY = options.shadow.offsetY ?? 5;
    setTextStyle(ctx, { ...options, fontSize, align: 'center' });
    ctx.fillText(text, x, y, options.maxWidth);
    ctx.restore();
  }
  setTextStyle(ctx, { ...options, fontSize, align: 'center' });
  ctx.fillText(text, x, y, options.maxWidth);
}

function drawRightText(ctx, text, x, y, options) {
  if (!text) return;
  const fontSize = fitText(ctx, text, {
    maxWidth: options.maxWidth ?? 9999,
    startSize: options.fontSize,
    minSize: options.minSize ?? Math.max(14, options.fontSize - 10),
    fontFamily: options.fontFamily,
    weight: options.weight,
  });
  setTextStyle(ctx, { ...options, fontSize, align: 'right' });
  ctx.fillText(text, x, y, options.maxWidth);
}

function drawLine(ctx, x1, y1, x2, y2, color = 'rgba(0,0,0,0.1)', width = 1) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function createCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_SIZE.width;
  canvas.height = CANVAS_SIZE.height;
  return canvas;
}

function drawMeatPage(ctx, config, background, data, items) {
  ctx.drawImage(background, 0, 0, CANVAS_SIZE.width, CANVAS_SIZE.height);
  const validityText = buildValidityText(data.validFrom, data.validTo, data.customValidityText);
  drawCenteredText(ctx, validityText, config.validity.x, config.validity.y, {
    fontSize: config.validity.fontSize,
    fontFamily: 'Vazirmatn',
    weight: 700,
    color: '#1a1717',
    maxWidth: config.validity.maxWidth,
  });

  items.forEach((item, index) => {
    const centerY = config.rows.startY + index * config.rows.rowHeight;
    drawRightText(ctx, item.name?.trim() || '-', config.rows.productX, centerY, {
      fontSize: 26,
      fontFamily: 'Vazirmatn',
      weight: 800,
      color: '#0f0f0f',
      maxWidth: 290,
      minSize: 20,
    });
    drawCenteredText(ctx, formatPrice(item.price) || '-', config.rows.priceX, centerY, {
      fontSize: 28,
      fontFamily: 'IRANSansFaNum',
      weight: 700,
      color: '#b1081e',
      maxWidth: 230,
      minSize: 20,
    });
    drawLine(ctx, config.rows.dividerX, centerY - 22, config.rows.dividerX, centerY + 20, 'rgba(0,0,0,0.09)', 2);
    drawLine(ctx, config.rows.lineStartX, centerY + 33, config.rows.lineEndX, centerY + 33, 'rgba(0,0,0,0.08)', 1.2);
  });
}

function drawChickenRow(ctx, x, y, width, height, radius, priceWidth, item) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.08)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  fillRoundRect(ctx, x, y, width, height, radius, '#e9dfd9');
  ctx.restore();

  fillRoundRect(ctx, x, y, priceWidth, height, radius, '#b2081e');
  strokeRoundRect(ctx, x, y, width, height, radius, 'rgba(255,255,255,0.95)', 3);

  drawCenteredText(ctx, formatPrice(item.price) || '-', x + priceWidth / 2, y + height / 2 + 1, {
    fontSize: 30,
    fontFamily: 'IRANSansFaNum',
    weight: 700,
    color: '#ffffff',
    maxWidth: priceWidth - 20,
    minSize: 20,
  });

  drawCenteredText(ctx, item.name?.trim() || '-', x + priceWidth + (width - priceWidth) / 2, y + height / 2 + 1, {
    fontSize: 31,
    fontFamily: 'Vazirmatn',
    weight: 800,
    color: '#101010',
    maxWidth: width - priceWidth - 24,
    minSize: 19,
  });
}

function drawChickenPage(ctx, config, background, data, items) {
  ctx.drawImage(background, 0, 0, CANVAS_SIZE.width, CANVAS_SIZE.height);
  const validityText = buildValidityText(data.validFrom, data.validTo, data.customValidityText);
  drawCenteredText(ctx, validityText, config.validity.x, config.validity.y, {
    fontSize: config.validity.fontSize,
    fontFamily: 'Vazirmatn',
    weight: 700,
    color: '#1a1717',
    maxWidth: config.validity.maxWidth,
  });

  items.forEach((item, index) => {
    const rowY = config.rows.startY + index * (config.rows.rowHeight + config.rows.gap);
    drawChickenRow(ctx, config.rows.x, rowY, config.rows.width, config.rows.rowHeight, config.rows.radius, config.rows.priceWidth, item);
  });
}

function drawDiscountCardHeader(ctx, config) {
  fillRoundRect(ctx, config.card.x, config.card.y, config.card.width, config.card.headerHeight, config.card.radius, '#b1081e');
  drawCenteredText(ctx, 'دسته', config.card.categoryX, config.card.y + config.card.headerHeight / 2 + 1, {
    fontSize: 22,
    fontFamily: 'Vazirmatn',
    weight: 800,
    color: '#ffffff',
    maxWidth: 90,
  });
  drawCenteredText(ctx, 'محصول', config.card.productX, config.card.y + config.card.headerHeight / 2 + 1, {
    fontSize: 23,
    fontFamily: 'Vazirmatn',
    weight: 800,
    color: '#ffffff',
    maxWidth: 170,
  });
  drawCenteredText(ctx, 'قیمت اصلی', config.card.originalPriceX, config.card.y + config.card.headerHeight / 2 + 1, {
    fontSize: 21,
    fontFamily: 'Vazirmatn',
    weight: 800,
    color: '#ffffff',
    maxWidth: 150,
  });
  drawCenteredText(ctx, 'قیمت ویژه', config.card.specialPriceX, config.card.y + config.card.headerHeight / 2 + 1, {
    fontSize: 21,
    fontFamily: 'Vazirmatn',
    weight: 800,
    color: '#ffffff',
    maxWidth: 150,
  });
}

async function getIcon(src) {
  if (ICON_CACHE.has(src)) return ICON_CACHE.get(src);
  const icon = await loadImage(src);
  ICON_CACHE.set(src, icon);
  return icon;
}

async function drawDiscountPage(ctx, config, background, data, items) {
  ctx.drawImage(background, 0, 0, CANVAS_SIZE.width, CANVAS_SIZE.height);

  drawCenteredText(ctx, data.title || 'تخفیف ویژه تا روز شنبه', config.bannerTitle.x, config.bannerTitle.y, {
    fontSize: config.bannerTitle.fontSize,
    fontFamily: 'Vazirmatn',
    weight: 900,
    color: '#ffffff',
    maxWidth: config.bannerTitle.maxWidth,
    minSize: 27,
    shadow: { color: 'rgba(0,0,0,0.55)', blur: 6, offsetY: 5 },
  });

  const bodyHeight = items.length * config.card.rowHeight + config.card.bodyPaddingBottom;
  const bodyY = config.card.y + config.card.headerHeight - 1;
  fillRoundRect(ctx, config.card.x, bodyY, config.card.width, bodyHeight, config.card.radius, '#e9dfd8');
  strokeRoundRect(ctx, config.card.x, bodyY, config.card.width, bodyHeight, config.card.radius, 'rgba(255,255,255,0.92)', 3);
  drawDiscountCardHeader(ctx, config);

  const cowIcon = await getIcon(config.categoryIcons.cow);
  const chickenIcon = await getIcon(config.categoryIcons.chicken);

  items.forEach((item, index) => {
    const rowTop = bodyY + 8 + index * config.card.rowHeight;
    const rowCenter = rowTop + config.card.rowHeight / 2 - 5;

    if (index > 0) {
      drawLine(ctx, config.card.x + 38, rowTop, config.card.x + config.card.width - 38, rowTop, 'rgba(0,0,0,0.12)', 1.2);
    }

    fillRoundRect(ctx, 81, rowCenter - 26, 175, 52, 14, '#b1081e');
    drawCenteredText(ctx, formatPrice(item.specialPrice) || '-', 168, rowCenter + 2, {
      fontSize: 26,
      fontFamily: 'IRANSansFaNum',
      weight: 700,
      color: '#ffffff',
      maxWidth: 150,
      minSize: 18,
    });

    drawCenteredText(ctx, formatPrice(item.originalPrice) || '-', config.card.originalPriceX, rowCenter + 1, {
      fontSize: 23,
      fontFamily: 'IRANSansFaNum',
      weight: 500,
      color: '#3c3b3b',
      maxWidth: 130,
      minSize: 18,
    });
    drawLine(ctx, config.card.originalPriceX - 58, rowCenter, config.card.originalPriceX + 58, rowCenter - 4, 'rgba(30,30,30,0.8)', 3);

    drawRightText(ctx, item.name?.trim() || '-', 628, rowCenter + 1, {
      fontSize: 28,
      fontFamily: 'Vazirmatn',
      weight: 800,
      color: '#0f0f0f',
      maxWidth: 180,
      minSize: 18,
    });

    const iconBg = item.category === 'cow' ? '#f0e1e3' : '#e4efe7';
    const icon = item.category === 'cow' ? cowIcon : chickenIcon;
    fillRoundRect(ctx, 725, rowCenter - 24, 48, 48, 12, iconBg);
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.drawImage(icon, 733, rowCenter - 16, 32, 32);
    ctx.restore();
  });
}

export async function renderTemplatePages(templateId, data) {
  const config = TEMPLATE_CONFIG[templateId];
  const background = await loadImage(config.background);
  const items = Array.isArray(data.items) ? data.items.filter((item) => Object.values(item).some((v) => String(v || '').trim())) : [];
  const chunks = chunkArray(items, config.pageSize);

  const pages = [];
  for (const chunk of chunks) {
    const canvas = createCanvas();
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (templateId === 'meat') {
      drawMeatPage(ctx, config, background, data, chunk);
    } else if (templateId === 'chicken') {
      drawChickenPage(ctx, config, background, data, chunk);
    } else if (templateId === 'discounts') {
      await drawDiscountPage(ctx, config, background, data, chunk);
    }

    pages.push(canvas);
  }
  return pages;
}

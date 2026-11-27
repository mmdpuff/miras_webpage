export function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function chunkArray(arr, size) {
  if (!arr.length) return [[]];
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

export function toPersianDigits(input) {
  return String(input ?? '').replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
}

export function normalizeDigits(input) {
  return String(input ?? '')
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
}

export function formatPrice(input) {
  const cleaned = normalizeDigits(input).replace(/[^\d]/g, '');
  if (!cleaned) return '';
  return toPersianDigits(Number(cleaned).toLocaleString('en-US'));
}

export function buildValidityText(validFrom, validTo, customText = '', singleValue = '') {
  const single = String(singleValue || '').trim();
  if (single) {
    const normalizedSingle = normalizeDigits(single);
    const dateLike = /^[\d\/\-\.\s]+$/.test(normalizedSingle);
    if (dateLike) return `اعتبار قیمت ها: تا ${toPersianDigits(normalizedSingle)}`;
    return single;
  }
  if (customText?.trim()) return customText.trim();
  if (validFrom && validTo) {
    return `اعتبار قیمت ها: ${toPersianDigits(validFrom)} تا ${toPersianDigits(validTo)}`;
  }
  if (validFrom) return `اعتبار قیمت ها: از ${toPersianDigits(validFrom)}`;
  if (validTo) return `اعتبار قیمت ها: تا ${toPersianDigits(validTo)}`;
  return '';
}

export function sanitizeFileName(input) {
  return String(input || 'story')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-\u0600-\u06FF]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'story';
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function canvasToBlob(canvas, mime = 'image/png', quality = 0.98) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('ساخت فایل خروجی ناموفق بود.'));
    }, mime, quality);
  });
}

export function debounce(fn, wait = 240) {
  let timer = 0;
  return (...args) => {
    clearTimeout(timer);
    timer = window.setTimeout(() => fn(...args), wait);
  };
}

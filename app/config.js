export const APP_STORAGE_KEY = 'mirat-protein-story-maker-v1';

export const CANVAS_SIZE = {
  width: 864,
  height: 1536,
};

// اگر بعداً خواستی جای متن‌ها یا تعداد آیتم در هر صفحه را عوض کنی،
// مهم‌ترین فایل برای ویرایش همین config.js است.
export const TEMPLATE_CONFIG = {
  meat: {
    id: 'meat',
    label: 'گوشت',
    description: 'قیمت روز گوشت قرمز',
    filePrefix: 'goosht-rooz',
    pageSize: 9,
    background: 'assets/templates/meat-blank.jpg',
    titleInBackground: true,
    validity: { x: 432, y: 393, maxWidth: 620, fontSize: 30 },
    rows: {
      startY: 578,
      rowHeight: 62,
      dividerX: 434,
      dividerHeight: 42,
      productX: 736,
      priceX: 285,
      lineStartX: 70,
      lineEndX: 794,
    },
  },
  chicken: {
    id: 'chicken',
    label: 'مرغ',
    description: 'قیمت روز محصولات مرغ',
    filePrefix: 'morgh-rooz',
    pageSize: 4,
    background: 'assets/templates/chicken-blank.jpg',
    titleInBackground: true,
    validity: { x: 432, y: 393, maxWidth: 620, fontSize: 30 },
    rows: {
      startY: 547,
      rowHeight: 105,
      gap: 16,
      x: 62,
      width: 740,
      priceWidth: 371,
      radius: 30,
    },
  },
  discounts: {
    id: 'discounts',
    label: 'تخفیفات',
    description: 'محصولات منتخب دارای تخفیف',
    filePrefix: 'takhfif-viije',
    pageSize: 3,
    background: 'assets/templates/discount-blank.jpg',
    bannerTitle: { x: 432, y: 267, maxWidth: 710, fontSize: 43 },
    card: {
      x: 28,
      y: 680,
      width: 808,
      headerHeight: 79,
      rowHeight: 86,
      bodyPaddingBottom: 18,
      radius: 30,
      categoryX: 756,
      productX: 620,
      originalPriceX: 391,
      specialPriceX: 168,
    },
    categoryIcons: {
      cow: 'assets/icons/cow.svg',
      chicken: 'assets/icons/chicken.svg',
    },
  },
};

export const TEMPLATE_ORDER = ['meat', 'chicken', 'discounts'];

export const SAMPLE_DATA = {
  meat: {
    validFrom: '1405/09/05',
    validTo: '1405/09/07',
    customValidityText: '',
    items: [
      { name: 'قلوه گاه یک تیکه', price: '1100000' },
      { name: 'ران گردینه نرینه', price: '1849000' },
      { name: 'کتف', price: '1849000' },
      { name: 'گردن', price: '1800000' },
      { name: 'سر سینه', price: '1249000' },
      { name: 'شلحه گوسفندی', price: '730000' },
      { name: 'پیش ناف', price: '890000' },
      { name: 'جگر', price: '2200000' },
      { name: 'دنبه', price: '800000' },
      { name: 'ماهیچه', price: '960000' },
    ],
  },
  chicken: {
    validFrom: '1405/09/05',
    validTo: '1405/09/07',
    customValidityText: '',
    items: [
      { name: 'سینه', price: '300000' },
      { name: 'فیله', price: '410000' },
      { name: 'ران', price: '240000' },
      { name: 'بال کبابی', price: '280000' },
      { name: 'کتف', price: '210000' },
    ],
  },
  discounts: {
    title: 'تخفیف ویژه تا روز شنبه',
    items: [
      { category: 'cow', name: 'شفه نرینه', originalPrice: '1600000', specialPrice: '1570000' },
      { category: 'chicken', name: 'پاچین کبابی', originalPrice: '290000', specialPrice: '280000' },
      { category: 'chicken', name: 'بال کبابی', originalPrice: '290000', specialPrice: '280000' },
      { category: 'cow', name: 'بیفتک', originalPrice: '980000', specialPrice: '920000' },
    ],
  },
};

export const DEFAULT_STATE = {
  activeTemplate: 'meat',
  exportFormat: 'png',
  filePrefix: '',
  meat: {
    validFrom: '',
    validTo: '',
    customValidityText: '',
    items: [{ name: '', price: '' }],
  },
  chicken: {
    validFrom: '',
    validTo: '',
    customValidityText: '',
    items: [{ name: '', price: '' }],
  },
  discounts: {
    title: 'تخفیف ویژه تا روز شنبه',
    items: [{ category: 'cow', name: '', originalPrice: '', specialPrice: '' }],
  },
};

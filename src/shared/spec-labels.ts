/** Specification labels are stored in Arabic. This list gives their English form for the English pages. */
export const SPEC_LABELS: [ar: string, en: string][] = [
  ['المنافذ', 'Ports'],
  ['سعة التحويل', 'Switching capacity'],
  ['الإدارة', 'Management'],
  ['قدرة PoE', 'PoE budget'],
  ['جدول MAC', 'MAC address table'],
  ['الواجهات', 'Interfaces'],
  ['واجهة الاتصال', 'Interface'],
  ['المعايير اللاسلكية', 'Wireless standards'],
  ['التردد', 'Frequency'],
  ['الدقة القصوى', 'Maximum resolution'],
  ['مستشعر الصورة', 'Image sensor'],
  ['زاوية الرؤية', 'Field of view'],
  ['الرؤية الليلية', 'Night vision'],
  ['ضغط الفيديو', 'Video compression'],
  ['معدل الإطارات', 'Frame rate'],
  ['التخزين المحلي', 'Local storage'],
  ['مقاومة الماء والغبار', 'Weather resistance'],
  ['السعة', 'Capacity'],
  ['سرعة النقل', 'Transfer rate'],
  ['سرعة الدوران', 'Disk speed'],
  ['المقاس', 'Form factor'],
  ['الذاكرة المؤقتة', 'Cache size'],
  ['سعة التحميل', 'Loading capacity'],
  ['الخامة', 'Material'],
  ['السُمك', 'Thickness'],
  ['غلاف الكابل', 'Jacket'],
  ['القطر الخارجي', 'Outer diameter'],
  ['مصدر الطاقة', 'Power supply'],
  ['أقصى استهلاك', 'Maximum power consumption'],
  ['اللون', 'Color'],
  ['الأبعاد', 'Dimensions'],
  ['الوزن', 'Weight'],
  ['حرارة التشغيل', 'Operating temperature'],
];

const ENGLISH = new Map(SPEC_LABELS);

export function specLabel(label: string, lang: 'ar' | 'en'): string {
  return lang === 'en' ? (ENGLISH.get(label) ?? label) : label;
}

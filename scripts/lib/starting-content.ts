import type { SiteContent } from '../../src/shared/site-content.ts';

/** Arabic names for the old site's English-only Categories, in the order the new site shows them, and the Product whose picture represents each. */
export const CATEGORIES: Record<string, { ar: string; en?: string; pictureOf?: string }> = {
  switches: { ar: 'سويتشات', pictureOf: 'ES228GMP' },
  wireless: { ar: 'شبكات لاسلكية', pictureOf: 'AP362E' },
  voip: { ar: 'سنترالات وهواتف IP', en: 'IP Phones & PBX', pictureOf: 'GRP2602(P)' },
  'ip-surveillance': { ar: 'كاميرات مراقبة', en: 'Surveillance Cameras', pictureOf: 'Tapo C520WS' },
  'network-accessories': { ar: 'ملحقات الشبكات', pictureOf: 'PL-PP24-FTP-W' },
  'cables-accessories': { ar: 'كابلات', en: 'Cables', pictureOf: '206141115' },
  rack: { ar: 'راكات', en: 'Racks', pictureOf: 'FS6622' },
  routers: { ar: 'راوترات', pictureOf: 'ER7206' },
  'access-point': { ar: 'نقاط الوصول', en: 'Access Points' },
  usb: { ar: 'أجهزة USB', en: 'USB Devices' },
  '3g-4g-lte': { ar: 'راوترات 4G' },
  trancievers: { ar: 'وحدات ألياف ضوئية', en: 'Transceivers' },
  fingerprint: { ar: 'أجهزة البصمة والحضور', en: 'Fingerprint & Attendance' },
  xdsl: { ar: 'راوترات DSL', en: 'xDSL' },
  'hard-drive': { ar: 'أقراص صلبة', en: 'Hard Drives' },
  'network-cards': { ar: 'كروت شبكة' },
  'memory-card': { ar: 'بطاقات ذاكرة', en: 'Memory Cards' },
  adapters: { ar: 'محولات' },
  gateway: { ar: 'بوابات الاتصال', en: 'Gateways' },
  tools: { ar: 'أدوات' },
  'load-balancer': { ar: 'موزعات الأحمال', en: 'Load Balancers' },
  'poe-adapters': { ar: 'محولات PoE' },
  'firewalls-ips': { ar: 'جدران الحماية' },
  'mass-storage': { ar: 'وحدات تخزين', en: 'Network Storage' },
  'media-converters': { ar: 'محولات ألياف ضوئية' },
  'networking-equipment': { ar: 'معدات شبكات', en: 'Networking Equipment' },
  ups: { ar: 'أجهزة UPS' },
  vpn: { ar: 'أجهزة VPN' },
  others: { ar: 'منتجات أخرى' },
};

export const SHOWCASE_MODELS = ['PL-PP24-FTP-W', 'TL-SG3452P', 'DGS-F1210-18PS-E', 'ER7206'];
export const FEATURED_MODELS = ['GRP2602(P)', 'DPH-400G/F5', 'TS-832PX-4G', 'FS6622'];

export const SITE_CONTENT: Omit<SiteContent, 'showcase'> = {
  homeTitle: { ar: 'كل أجهزة شبكتك، من الكابل إلى السحابة', en: 'Everything for your network, from cable to cloud' },
  homeText: {
    ar: 'سويتشات وراوترات وكاميرات وسنترالات من D-Link وTP-Link وCisco وغيرها. اجمع طلبك في السلة وأرسله إلينا عبر واتساب',
    en: 'Switches, routers, cameras and phone systems from D-Link, TP-Link, Cisco and more. Fill your cart and send it to us on WhatsApp',
  },
  priceNotice: {
    ar: 'تتغير الأسعار مع سعر العملة. نؤكد لك السعر النهائي والتوفر عبر واتساب قبل الدفع',
    en: 'Prices follow the exchange rate. We confirm the final price and availability on WhatsApp before you pay',
  },
  whatsapp: '01224077567',
  mobile: '01125024555',
  landline: '02 23494014',
  email: 'sales@citycomeg.com',
  hours: { ar: 'من السبت إلى الخميس، 9 ص إلى 5 م', en: 'Saturday to Thursday, 9 AM to 5 PM' },
  office: {
    ar: '2أ عمارة الهيئة العربية للتصنيع، شارع مكرم عبيد، مدينة نصر، أمام بنك قطر الوطني',
    en: '2A Arab Organization for Industrialization Buildings, Makram Ebeid St, Nasr City, Cairo, opposite QNB',
  },
  showroom: {
    ar: 'إي زون مول، الدور الأول، شارع عطية الصوالحي، الحي الثامن، مدينة نصر',
    en: 'E Zone Mall, 1st floor, Attia El Sawalhy St, 8th District, Nasr City, Cairo',
  },
  facebook: 'https://www.facebook.com/CityComegypt',
  instagram: 'https://www.instagram.com/citycomeg/',
  linkedin: 'https://www.linkedin.com/company/citycomeg',
  youtube: 'https://www.youtube.com/user/dlinkegypt',
};

/** The About page is the old site's text, with its Arabic rewritten in Modern Standard Arabic. */
export const PAGES = [
  {
    slug: 'about-us',
    titleAr: 'من نحن',
    titleEn: 'About us',
    bodyAr: `<p>سيتي كوم شركة مصرية متخصصة في حلول الشبكات وأنظمة المراقبة والاتصالات، ومقرها مدينة نصر بالقاهرة. نوفر كل ما تحتاجه شبكتك من الكابل إلى السحابة: راوترات وسويتشات ونقاط وصول وكاميرات مراقبة وأنظمة إنتركم وتحكم في الدخول وهواتف IP ووحدات تخزين.</p>
<p>نحن موزع معتمد لشركة D-Link في مصر، ومتخصصون في حلول الاتصالات الصوتية عبر الشبكة (VoIP). ونوزع أيضًا منتجات TP-Link وCisco وAruba وHikvision وZKTeco وGrandstream وProlink وTapo وImou وWD وQNAP.</p>
<p>نعمل مع الشركات والمصانع والفنادق والعيادات والمقاولين، ومع تجار التجزئة الذين يحتاجون إلى منتجات أصلية بسعر الجملة.</p>
<h3>ما نقدمه</h3>
<ul><li>منتجات أصلية بضمان الوكيل، ومخزون جاهز للتسليم</li><li>أسعار جملة للتجار والمشروعات، وعروض أسعار رسمية</li><li>المساعدة في اختيار الطراز المناسب قبل الشراء، والدعم الفني بعده</li><li>التوريد والتركيب للشركات والمشروعات</li></ul>`,
    bodyEn: `<p>City Com is an Egyptian company specialising in networking, surveillance and communications solutions, based in Nasr City, Cairo. From cable to cloud: routers, switches, access points, CCTV cameras, intercom and access control, IP phones and storage.</p>
<p>We are an authorised D-Link distributor in Egypt, specialising in VoIP solutions. We also distribute TP-Link, Cisco, Aruba, Hikvision, ZKTeco, Grandstream, Prolink, Tapo, Imou, WD and QNAP.</p>
<p>We work with companies, factories, hotels, clinics and contractors, and with retailers who need genuine products at wholesale prices.</p>
<h3>What we offer</h3>
<ul><li>Genuine products with the distributor warranty, in stock and ready to deliver</li><li>Wholesale pricing for dealers and projects, with formal quotations</li><li>Help choosing the right model before you buy, and technical support after</li><li>Supply and installation for companies and projects</li></ul>`,
  },
  {
    slug: 'faq',
    titleAr: 'الأسئلة الشائعة',
    titleEn: 'Frequently asked questions',
    bodyAr: `<h3>كيف أطلب من الموقع؟</h3><p>أضف المنتجات إلى السلة، ثم اضغط «أرسل الطلب عبر واتساب». يصلنا طلبك كاملًا في رسالة واحدة ونرد عليك.</p>
<h3>هل أدفع عبر الموقع؟</h3><p>لا. نتفق معك على الدفع والاستلام بعد تأكيد الطلب عبر واتساب.</p>
<h3>هل الأسعار نهائية؟</h3><p>تتغير الأسعار مع سعر العملة، لذلك نؤكد لك السعر النهائي والتوفر قبل الدفع.</p>
<h3>ماذا يعني «السعر عند الطلب»؟</h3><p>أضف المنتج إلى السلة كالمعتاد، ونرسل إليك سعره عبر واتساب.</p>
<h3>لا أعرف الطراز المناسب، ماذا أفعل؟</h3><p>راسلنا عبر واتساب واذكر عدد الأجهزة والكاميرات لديك، ونرشح لك الطراز المناسب.</p>`,
    bodyEn: `<h3>How do I order?</h3><p>Add products to your cart, then press “Send order on WhatsApp”. We receive the whole order in one message and reply to you.</p>
<h3>Do I pay on this site?</h3><p>No. We agree on payment and delivery with you after confirming the order on WhatsApp.</p>
<h3>Are the prices final?</h3><p>Prices follow the exchange rate, so we confirm the final price and availability before you pay.</p>
<h3>What does “Price on request” mean?</h3><p>Add the product to your cart as usual, and we will send you its price on WhatsApp.</p>
<h3>I am not sure which model I need. What should I do?</h3><p>Message us on WhatsApp with the number of devices and cameras you have, and we will recommend a model.</p>`,
  },
  {
    slug: 'contact-us',
    titleAr: 'تواصل معنا',
    titleEn: 'Contact us',
    bodyAr: '<p>راسلنا عبر واتساب أو اتصل بنا في مواعيد العمل، أو زرنا في المكتب أو المعرض.</p>',
    bodyEn: '<p>Message us on WhatsApp, call during working hours, or visit our office or showroom.</p>',
  },
];

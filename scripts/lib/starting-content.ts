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

/** Logos in public/brand/logos, by Brand name. */
export const BRAND_LOGOS: Record<string, string> = {
  APC: '/brand/logos/apc.svg',
  Aruba: '/brand/logos/aruba.svg',
  Cisco: '/brand/logos/cisco.svg',
  'D-Link': '/brand/logos/d-link.svg',
  Edimax: '/brand/logos/edimax.webp',
  Grandstream: '/brand/logos/grandstream.webp',
  Huawei: '/brand/logos/huawei.webp',
  Kingston: '/brand/logos/kingston.svg',
  Mercusys: '/brand/logos/mercusys.webp',
  MikroTik: '/brand/logos/mikrotik.svg',
  PRORACK: '/brand/logos/prorack.webp',
  'Premium-Line': '/brand/logos/premium-line.webp',
  Prolink: '/brand/logos/prolink.webp',
  QNAP: '/brand/logos/qnap.svg',
  Ruijie: '/brand/logos/ruijie.svg',
  'TP-Link': '/brand/logos/tp-link.svg',
  Tapo: '/brand/logos/tapo.svg',
  Tenda: '/brand/logos/tenda.webp',
  UGREEN: '/brand/logos/ugreen.webp',
  Ubiquiti: '/brand/logos/ubiquiti.svg',
  WD: '/brand/logos/wd.svg',
  ZKTeco: '/brand/logos/zkteco.webp',
};

export const FEATURED_MODELS = ['GRP2602(P)', 'DPH-400G/F5', 'TS-832PX-4G', 'FS6622'];

export const SITE_CONTENT: Omit<SiteContent, 'banner'> = {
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
  {
    // Describes what the code really stores: src/orders.ts, src/client/cart.tsx, src/client/cart-store.ts and src/admin/session.ts. Keep them in step.
    slug: 'privacy-policy',
    titleAr: 'سياسة الخصوصية',
    titleEn: 'Privacy policy',
    bodyAr: `<p>توضح هذه الصفحة البيانات التي نجمعها حين تستخدم موقع سيتي كوم، ولماذا نحتاج إليها، ومن يطّلع عليها. آخر تحديث: 24 ديسمبر 2026.</p>
<h3>البيانات التي نحفظها حين ترسل طلبًا</h3>
<p>عند الضغط على زر إرسال الطلب، نحفظ في نظامنا نسخة منه تشمل:</p>
<ul><li>الاسم أو اسم الشركة</li><li>رقم الهاتف</li><li>ملاحظاتك إن كتبتها</li><li>المنتجات والكميات والأسعار ووقت الطلب</li></ul>
<p>نستخدم هذه البيانات للرد عليك وتأكيد السعر والتوفر وتجهيز الطلب ومتابعته بعد البيع. ولا نستخدمها في الإعلانات.</p>
<h3>الدفع</h3>
<p>لا يوجد دفع عبر الموقع، ولا نطلب فيه بيانات بطاقتك البنكية. لا ترسلها إلينا في ملاحظات الطلب.</p>
<h3>ما يُحفظ على جهازك</h3>
<p>يحفظ متصفحك محتويات السلة، والاسم ورقم الهاتف بعد إرسال طلب، حتى لا تكتبهما مرة أخرى. تبقى هذه البيانات على جهازك، ويمكنك حذفها بمسح بيانات الموقع من إعدادات المتصفح. ولا نستخدم ملفات تعريف ارتباط للإعلانات أو لتتبع الزوار.</p>
<h3>من يطّلع على بياناتك</h3>
<p>لا نبيع بياناتك. يطّلع عليها فريق سيتي كوم المسؤول عن الطلبات، وتمر عبر خدمتين نعتمد عليهما:</p>
<ul><li><strong>واتساب:</strong> يُرسل طلبك من حسابك على واتساب، وتسري على الرسالة سياسة خصوصية واتساب.</li><li><strong>Cloudflare:</strong> تستضيف الموقع وبياناته على خوادم قد تكون خارج مصر، وتعالج بيانات تقنية مثل عنوان IP ونوع المتصفح لتشغيل الموقع وحمايته.</li></ul>
<p>وقد نفصح عن بيانات إذا ألزمنا القانون بذلك.</p>
<h3>دخول مديري الموقع</h3>
<p>يدخل مديرو الموقع إلى لوحة الإدارة بحساب Google. نستخدم عنوان البريد الإلكتروني فقط للتأكد من أن الحساب مسموح له بالدخول، ونحفظه في ملف تعريف ارتباط ينتهي بعد 14 يومًا. ولا نطلب الوصول إلى الرسائل أو الملفات أو أي بيانات أخرى في حساب Google.</p>
<h3>مدة الاحتفاظ بالبيانات</h3>
<p>نحتفظ بنسخة الطلب ما دمنا نحتاج إليها لتنفيذه وخدمة ما بعد البيع والضمان، أو للمدة التي يلزمنا بها القانون.</p>
<h3>حقوقك</h3>
<p>يمكنك أن تطلب الاطلاع على بياناتك أو تصحيحها أو حذفها. <a href="/ar/contact-us">تواصل معنا</a> واذكر رقم الهاتف الذي طلبت به.</p>
<h3>تعديل هذه السياسة</h3>
<p>إذا غيّرنا طريقة تعاملنا مع بياناتك، فسنحدّث هذه الصفحة وتاريخها.</p>`,
    bodyEn: `<p>This page explains what information we collect when you use the City Com website, why we need it, and who sees it. Last updated: 24 December 2026.</p>
<h3>What we keep when you send an order</h3>
<p>When you press the button to send your order, we save a copy of it in our system. It includes:</p>
<ul><li>Your name or company name</li><li>Your phone number</li><li>Your notes, if you wrote any</li><li>The products, quantities, prices and time of the order</li></ul>
<p>We use this information to reply to you, confirm price and availability, prepare your order, and support you after the sale. We do not use it for advertising.</p>
<h3>Payment</h3>
<p>There is no payment on this website, and we never ask for your bank card details here. Please do not send them in your order notes.</p>
<h3>What is kept on your device</h3>
<p>Your browser keeps the contents of your cart. After you send an order, it also keeps your name and phone number, so you do not have to type them again. This stays on your device, and you can remove it by clearing this site's data in your browser settings. We do not use advertising or tracking cookies.</p>
<h3>Who sees your information</h3>
<p>We do not sell your information. The City Com team that handles orders sees it, and it passes through two services we rely on:</p>
<ul><li><strong>WhatsApp:</strong> your order is sent from your own WhatsApp account, and WhatsApp's privacy policy applies to the message.</li><li><strong>Cloudflare:</strong> hosts the website and its data on servers that may be outside Egypt, and processes technical data such as IP address and browser type to run and protect the site.</li></ul>
<p>We may also disclose information if the law requires it.</p>
<h3>Sign-in for site managers</h3>
<p>Site managers sign in to the admin area with a Google account. We use only the email address, to check that the account is allowed in, and keep it in a cookie that expires after 14 days. We do not ask for access to emails, files or anything else in the Google account.</p>
<h3>How long we keep information</h3>
<p>We keep the copy of your order for as long as we need it to fulfil the order and provide after-sales and warranty service, or for as long as the law requires.</p>
<h3>Your rights</h3>
<p>You can ask to see, correct or delete your information. <a href="/contact-us">Contact us</a> and give the phone number you ordered with.</p>
<h3>Changes to this policy</h3>
<p>If we change how we handle your information, we will update this page and its date.</p>`,
  },
];

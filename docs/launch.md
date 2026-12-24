# دليل إطلاق الموقع

الموقع جاهز للنشر على الخطة المجانية من Cloudflare. ينفذ صاحب المتجر الخطوات 1 إلى 3 بنفسه، لأن شروط Cloudflare لا تسمح بإنشاء الحساب نيابة عنه.

## قبل البدء

- **أعد سحب المحتوى** من الموقع الحالي قبل الإطلاق مباشرة، لأن المتجر ما زال يضيف منتجات ويغيّر أسعارًا.
- لا تضف نموذجًا لبيانات البطاقات البنكية إلى الموقع. شروط الخطة المجانية تمنع ذلك.

## 1. حساب Cloudflare

1. أنشئ حسابًا على https://dash.cloudflare.com/sign-up ببريد صاحب المتجر.
2. فعّل **R2 Object Storage** من لوحة التحكم. يطلب Cloudflare بطاقة بنكية هنا. أول 10 جيجابايت مجانية، والموقع يتوقف عن قبول الصور عند 5 جيجابايت حتى لا تُحسب أي تكلفة.

## 2. الدخول إلى لوحة الإدارة بحساب Google

1. افتح https://console.cloud.google.com وأنشئ مشروعًا جديدًا.
2. من **Google Auth Platform** أكمل اسم التطبيق وبريد الدعم، واختر **External**، ثم انشر التطبيق (**Publish app**). لا يحتاج إلى مراجعة من Google لأنه يقرأ البريد فقط.
3. من **Clients** أنشئ عميلًا من نوع **Web application**، وأضف في **Authorized redirect URIs**:
   - `https://www.citycomeg.com/admin/callback`
   - `https://citycomeg.<اسم-حسابك>.workers.dev/admin/callback` للتجربة قبل نقل النطاق
4. احتفظ بـ Client ID وClient secret للخطوة التالية. لا ترسلهما في محادثة ولا تضعهما في الكود.

## 3. النشر على عنوان تجريبي

من جهاز عليه Node 22 ونسخة من المشروع:

```sh
npm install
npx wrangler login
npx wrangler d1 create citycomeg          # انسخ database_id إلى wrangler.jsonc
npx wrangler r2 bucket create citycomeg-images
npm run db:remote                          # ينشئ الجداول وينقل المنتجات، مرة واحدة فقط
npm run deploy
npx wrangler secret put ADMIN_EMAILS       # عناوين Gmail المسموح لها بالدخول، بينها فاصلة
npx wrangler secret put SESSION_SECRET     # نص عشوائي طويل، مثل ناتج: openssl rand -hex 32
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
```

> **تحذير:** الأمر `npm run db:remote` يستبدل كل المنتجات والأقسام والعلامات. لا تشغّله مرة أخرى بعد بدء التعديل من لوحة الإدارة.

جرّب الموقع على عنوان `workers.dev`: ابحث عن منتج، وأرسل طلبًا تجريبيًا عبر واتساب، وغيّر سعرًا من `/admin` وتأكد من ظهوره.

ثم راجع **Workers › citycomeg › Metrics › CPU Time** بعد تصفح عدة صفحات. الحد المجاني 10 مللي ثانية لكل طلب تقريبًا. إن اقترب منه، فعالجه قبل نقل النطاق.

## 4. نقل النطاق دون إيقاف البريد

البريد `sales@citycomeg.com` يعتمد على سجلات النطاق نفسه، لذلك تأتي هذه الخطوة بالترتيب:

1. سجّل كل سجلات DNS الحالية من لوحة الشركة المستضيفة، وخصوصًا **MX** و**TXT** (‏SPF وDKIM وDMARC) وأي سجل باسم `mail`.
2. أضف النطاق إلى Cloudflare (‏**Add a domain**، الخطة المجانية). يستورد Cloudflare السجلات تلقائيًا، لكنه قد يفوّت بعضها. قارنها بالقائمة وأضف الناقص، واجعل سجلات البريد **DNS only**.
3. غيّر خوادم الأسماء (Nameservers) عند مسجّل النطاق إلى ما يعرضه Cloudflare، وانتظر رسالة التفعيل.
4. أرسل رسالة إلى `sales@citycomeg.com` واستقبل ردًا منها قبل المتابعة.
5. احذف سجل `www` القديم، وأضف إلى `wrangler.jsonc` ثم شغّل `npm run deploy`:

   ```jsonc
   "routes": [{ "pattern": "www.citycomeg.com", "custom_domain": true }],
   "workers_dev": false,
   "preview_urls": false
   ```

6. من **Rules › Redirect Rules** استخدم القالب الذي يحوّل `citycomeg.com` إلى `www.citycomeg.com`.

لا تُلغِ الاستضافة القديمة قبل أسبوعين على الأقل. إن كان البريد مستضافًا عليها، فانقله أولًا.

## 5. بعد الإطلاق

- أضف الموقع إلى [Google Search Console](https://search.google.com/search-console) وأرسل `https://www.citycomeg.com/sitemap.xml`. روابط المنتجات والأقسام القديمة تعمل كما هي.
- راجع من لوحة الإدارة المنتجات التي بلا سعر، والأسماء العربية التي أُنشئت تلقائيًا من الأسماء الإنجليزية.
- خذ نسخة احتياطية كل فترة: `npx wrangler d1 export citycomeg --remote --output backup.sql`. ويحتفظ Cloudflare تلقائيًا بإمكانية الرجوع إلى أي لحظة في آخر 7 أيام.

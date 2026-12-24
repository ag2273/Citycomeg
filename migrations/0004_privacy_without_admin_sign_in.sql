-- The privacy policy is for Visitors, so it no longer describes how Admins sign in.
UPDATE pages SET
  body_ar = replace(body_ar, '<h3>دخول مديري الموقع</h3>
<p>يدخل مديرو الموقع إلى لوحة الإدارة بحساب Google. نستخدم عنوان البريد الإلكتروني فقط للتأكد من أن الحساب مسموح له بالدخول، ونحفظه في ملف تعريف ارتباط ينتهي بعد 14 يومًا. ولا نطلب الوصول إلى الرسائل أو الملفات أو أي بيانات أخرى في حساب Google.</p>
', ''),
  body_en = replace(body_en, '<h3>Sign-in for site managers</h3>
<p>Site managers sign in to the admin area with a Google account. We use only the email address, to check that the account is allowed in, and keep it in a cookie that expires after 14 days. We do not ask for access to emails, files or anything else in the Google account.</p>
', '')
WHERE slug = 'privacy-policy';
UPDATE catalogue_version SET version = version + 1;

-- English pages moved from /en to the root, and Arabic ones from the root to /ar. This corrects the links in texts already saved.
UPDATE pages SET
  body_ar = replace(body_ar, 'href="/contact-us"', 'href="/ar/contact-us"'),
  body_en = replace(body_en, 'href="/en/', 'href="/');
UPDATE catalogue_version SET version = version + 1;

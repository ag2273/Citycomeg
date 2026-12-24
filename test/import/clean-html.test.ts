import { expect, it } from 'vitest';
import { cleanHtml } from '../../src/shared/clean-html.ts';

it.each([
  ['<p onclick="x()">Hi <script>alert(1)</script><img src=x onerror=alert(1)>there</p>', '<p>Hi there</p>'],
  ['<a href="javascript:alert(1)">x</a>', '<a>x</a>'],
  ['<a href="https://dlink.com" style="color:red">D-Link</a>', '<a href="https://dlink.com" rel="noopener">D-Link</a>'],
  ['<h1>Title</h1><b>bold', '<h3>Title</h3><strong>bold</strong>'],
  ['</div></section><li>a', '<li>a</li>'],
  ['<div></div><p>&nbsp;</p><ul><li>one</li></ul>', '<ul><li>one</li></ul>'],
  ['5 < 6 & 7', '5 &lt; 6 &amp; 7'],
  ['<p>one<ul><li>two</li></ul></p>', '<p>one</p><ul><li>two</li></ul>'],
])('cleans %s', (dirty, clean) => {
  expect(cleanHtml(dirty)).toBe(clean);
});

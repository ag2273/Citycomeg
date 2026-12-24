import { Hono } from 'hono';
import { renderToString } from 'preact-render-to-string';
import type { Env } from '../env.ts';
import assets from '../generated/assets.json';
import { HttpError } from '../validate.ts';
import { adminApi } from './api.ts';
import { beginSignIn, endSession, finishSignIn, signedInAdmin, type SignInProblem } from './session.ts';

export const admin = new Hono<{ Bindings: Env }>();

const PROBLEMS: Record<SignInProblem, string> = {
  refused: 'هذا الحساب غير مسموح له بالدخول. اطلب من صاحب الموقع إضافة بريدك',
  failed: 'لم يكتمل تسجيل الدخول، أعد المحاولة',
  unavailable: 'لم يُجهَّز تسجيل الدخول بعد. راجع دليل الإطلاق',
};

function AdminPage({ problem, signedIn }: { problem?: string; signedIn: boolean }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
        <title>إدارة سيتي كوم</title>
        <link rel="icon" href="/brand/icon.png" />
        <link rel="stylesheet" href={assets.adminStyles} />
        {signedIn && <script type="module" src={assets.admin} />}
      </head>
      <body class="admin">
        {signedIn ? (
          <div id="app"><p class="loading">جارٍ التحميل</p></div>
        ) : (
          <main class="sign-in">
            <div class="panel">
              <img src="/brand/logo.png" alt="سيتي كوم" width="222" height="52" />
              <h1>إدارة الموقع</h1>
              {problem && <p class="problem" role="alert">{problem}</p>}
              <a class="button button-blue" href="/admin/login">الدخول بحساب Google</a>
            </div>
          </main>
        )}
      </body>
    </html>
  );
}

admin.use(async (c, next) => {
  await next();
  c.header('Cache-Control', 'no-store');
});

admin.get('/', async (c) => {
  const signedIn = (await signedInAdmin(c)) !== null;
  const problem = PROBLEMS[c.req.query('problem') as SignInProblem];
  return c.html(`<!doctype html>${renderToString(<AdminPage signedIn={signedIn} problem={problem} />)}`);
});
admin.get('/login', beginSignIn);
admin.get('/callback', finishSignIn);

admin.use('/api/*', async (c, next) => {
  if (!['GET', 'HEAD'].includes(c.req.method) && c.req.header('Origin') !== new URL(c.req.url).origin) throw new HttpError(403, 'طلب من موقع آخر');
  if (!(await signedInAdmin(c))) throw new HttpError(401, 'انتهت الجلسة، سجّل الدخول من جديد');
  return next();
});
admin.post('/api/logout', (c) => {
  endSession(c);
  return c.body(null, 204);
});
admin.route('/api', adminApi);

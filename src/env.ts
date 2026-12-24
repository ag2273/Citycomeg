export interface Env {
  DB: D1Database;
  IMAGES: R2Bucket;
  ORDER_LIMIT: RateLimit;
  /** Comma-separated addresses allowed into the admin. */
  ADMIN_EMAILS?: string;
  SESSION_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  /** Local development only: signs in as this address without Google. Ignored unless the site runs on localhost. */
  DEV_LOGIN_EMAIL?: string;
}

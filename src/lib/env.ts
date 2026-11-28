import "server-only";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

const isProd = process.env.NODE_ENV === "production";

/** On Vercel the production domain is provided automatically, so APP_URL is optional there. */
function resolveAppUrl() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

export const env = {
  get mongoUri() {
    return required("MONGODB_URI");
  },
  get authSecret() {
    const secret = required("AUTH_SECRET");
    if (secret.length < 32) throw new Error("AUTH_SECRET must be at least 32 characters");
    return secret;
  },
  appUrl: resolveAppUrl(),
  commissionRate: Math.min(Math.max(Number(process.env.PLATFORM_COMMISSION_RATE ?? 0.05), 0), 0.5),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME ?? "",
    apiKey: process.env.CLOUDINARY_API_KEY ?? "",
    apiSecret: process.env.CLOUDINARY_API_SECRET ?? "",
    get enabled() {
      return Boolean(this.cloudName && this.apiKey && this.apiSecret);
    },
  },
  /** Vercel Blob is used for uploads when a Blob store is connected to the project. */
  blobEnabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  mailFrom: process.env.MAIL_FROM ?? "Souqly <no-reply@example.com>",
  isProd,
  /**
   * Development-mode wallet: lets users "simulate" a top-up confirmation.
   * Always on locally; on a deployed site only when ALLOW_DEMO_WALLET=true (public demos).
   */
  demoWallet: !isProd || process.env.ALLOW_DEMO_WALLET === "true",
};

import "server-only";
import { env } from "./env";

type Mail = { to: string; subject: string; html: string; text: string };

/**
 * Sends transactional mail through Resend when RESEND_API_KEY is configured.
 * Without a provider (development) the message is printed to the server console.
 */
export async function sendMail(mail: Mail) {
  if (!env.resendApiKey) {
    console.info(`\n[mail:dev] To: ${mail.to}\n[mail:dev] Subject: ${mail.subject}\n${mail.text}\n`);
    return { delivered: false };
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.resendApiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.mailFrom, to: mail.to, subject: mail.subject, html: mail.html, text: mail.text }),
  });
  if (!res.ok) {
    console.error("[mail] provider error", res.status, await res.text());
    return { delivered: false };
  }
  return { delivered: true };
}

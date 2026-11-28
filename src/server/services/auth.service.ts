import "server-only";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "crypto";
import { User, Wallet } from "@/models";
import { ApiError } from "@/lib/api-error";
import { env } from "@/lib/env";
import { sendMail } from "@/lib/mail";
import { escapeRegex } from "@/lib/utils";
import type { RegisterInput } from "@/lib/validation";
import type { I18n } from "@/i18n/translator";

const BCRYPT_ROUNDS = 12;
// Compared against when the account does not exist, so response time does not reveal which accounts exist.
const DUMMY_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKcEeO5nB0JqF1dV4cG7R2qH6cY9Jm3JzW7xe";

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function registerUser(input: RegisterInput) {
  const [emailTaken, usernameTaken] = await Promise.all([
    User.exists({ email: input.email }),
    User.exists({ username: input.username }),
  ]);
  if (emailTaken || usernameTaken) {
    const fields: Record<string, string> = {};
    if (emailTaken) fields.email = "errors.emailTaken";
    if (usernameTaken) fields.username = "errors.usernameTaken";
    throw new ApiError(409, Object.values(fields)[0], undefined, fields);
  }
  const user = await User.create({
    displayName: input.displayName,
    username: input.username,
    email: input.email,
    passwordHash: await bcrypt.hash(input.password, BCRYPT_ROUNDS),
    role: "customer",
  });
  await Wallet.create({ user: user._id });
  return user;
}

export async function authenticate(identifier: string, password: string) {
  const id = identifier.trim().toLowerCase();
  const user = await User.findOne(id.includes("@") ? { email: id } : { username: id }).select(
    "+passwordHash role tokenVersion",
  );
  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) throw new ApiError(401, "errors.badCredentials");
  return user;
}

/** Always resolves the same way whether or not the address exists. In dev without a mail provider, returns the link. */
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function requestPasswordReset(email: string, { t }: I18n) {
  const user = await User.findOne({ email: new RegExp(`^${escapeRegex(email)}$`, "i") });
  if (!user) return { devLink: undefined };
  const token = randomBytes(32).toString("hex");
  user.resetTokenHash = hashToken(token);
  user.resetTokenExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();
  const link = `${env.appUrl}/reset-password?token=${token}`;
  const greeting = t("mail.resetGreeting", { name: user.displayName });
  const { delivered } = await sendMail({
    to: user.email,
    subject: t("mail.resetSubject"),
    text: `${greeting}\n\n${t("mail.resetBody")}\n${link}\n\n${t("mail.resetIgnore")}`,
    html: `<p>${escapeHtml(greeting)}</p><p>${t("mail.resetBody")}</p><p><a href="${link}">${link}</a></p><p>${t("mail.resetIgnore")}</p>`,
  });
  return { devLink: !delivered && !env.isProd ? link : undefined };
}

export async function resetPassword(token: string, password: string) {
  const user = await User.findOne({
    resetTokenHash: hashToken(token),
    resetTokenExpires: { $gt: new Date() },
  }).select("+resetTokenHash +resetTokenExpires role tokenVersion");
  if (!user) throw new ApiError(400, "errors.resetInvalid");
  user.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  user.resetTokenHash = undefined;
  user.resetTokenExpires = undefined;
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();
  return user;
}

export async function changePassword(userId: string, current: string, next: string) {
  const user = await User.findById(userId).select("+passwordHash role tokenVersion");
  if (!user) throw new ApiError(404, "errors.accountNotFound");
  if (!(await bcrypt.compare(current, user.passwordHash))) {
    throw new ApiError(400, "errors.wrongPassword", undefined, { currentPassword: "errors.wrongPasswordField" });
  }
  user.passwordHash = await bcrypt.hash(next, BCRYPT_ROUNDS);
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();
  return user;
}

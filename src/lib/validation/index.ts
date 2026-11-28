import { z } from "zod";
import { ORDER_STATUSES } from "@/lib/order-status";

/**
 * Messages are translation keys (under `v.*`); forms and the API translate them
 * into the user's language. Issues without an explicit message fall back to "v.invalid".
 */
z.config({ customError: () => "v.invalid" });

/** Media must come from our upload pipeline (local media route) or an https CDN. */
export const mediaUrl = z
  .string()
  .max(600)
  .refine((v) => v.startsWith("/api/media/") || /^https:\/\/[^\s]+$/.test(v), "v.mediaUrl");

const optionalMedia = z.union([mediaUrl, z.literal("")]).optional();

export const phoneDZ = z
  .string()
  .transform((v) => v.replace(/[\s.-]/g, ""))
  .refine((v) => /^0[5-7]\d{8}$/.test(v), "v.phone");

const objectId = z.string().regex(/^[a-f0-9]{24}$/i, "v.id");

/* ---------- Auth ---------- */

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "v.min3")
  .max(24, "v.max24")
  .regex(/^[a-z0-9_.]+$/, "v.usernameChars");

export const passwordSchema = z
  .string()
  .min(8, "v.passwordMin")
  .max(72, "v.passwordMax")
  .regex(/[a-zA-Z]/, "v.passwordLetter")
  .regex(/\d/, "v.passwordDigit");

export const registerSchema = z.object({
  displayName: z.string().trim().min(2, "v.min2").max(50),
  username: usernameSchema,
  email: z.string().trim().toLowerCase().email("v.email"),
  password: passwordSchema,
  accountType: z.enum(["customer", "seller"]),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "v.required"),
  password: z.string().min(1, "v.required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("v.email"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(20, "v.invalidLink"),
  password: passwordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "v.required"),
  newPassword: passwordSchema,
});

/* ---------- Profile ---------- */

export const profileSchema = z.object({
  displayName: z.string().trim().min(2, "v.min2").max(50),
  username: usernameSchema,
  bio: z.string().trim().max(160, "v.bioMax"),
  avatar: optionalMedia,
  phone: z.union([phoneDZ, z.literal("")]).optional(),
  wilaya: z.string().max(40).optional(),
});

/* ---------- Shop ---------- */

export const shopSchema = z.object({
  name: z.string().trim().min(2, "v.min2").max(60),
  description: z.string().trim().max(500),
  category: z.union([objectId, z.literal("")]).optional(),
  phone: phoneDZ,
  email: z.union([z.string().trim().email("v.email2"), z.literal("")]).optional(),
  wilaya: z.string().min(1, "v.chooseWilaya"),
  address: z.string().trim().max(200),
  logo: optionalMedia,
  cover: optionalMedia,
  deliveryFeeHome: z.number({ error: "v.amountRequired" }).int("v.invalid").min(0, "v.invalid").max(10000, "v.tooLarge"),
  deliveryFeeDesk: z.number({ error: "v.amountRequired" }).int("v.invalid").min(0, "v.invalid").max(10000, "v.tooLarge"),
  freeDeliveryThreshold: z.number({ error: "v.amountRequired" }).int("v.invalid").min(0, "v.invalid").max(1_000_000, "v.tooLarge"),
});

/* ---------- Product ---------- */

export const productSchema = z
  .object({
    title: z.string().trim().min(3, "v.min3").max(120),
    description: z.string().trim().max(4000),
    price: z.number({ error: "v.priceRequired" }).int("v.priceInteger").min(1, "v.priceInvalid").max(10_000_000, "v.tooLarge"),
    compareAtPrice: z.number().int().min(0).max(10_000_000).optional().nullable(),
    stock: z.number({ error: "v.stockRequired" }).int("v.invalid").min(0, "v.invalid").max(100_000, "v.tooLarge"),
    category: objectId,
    images: z.array(mediaUrl).min(1, "v.addImage").max(8, "v.maxImages"),
    video: optionalMedia,
    variants: z
      .array(
        z.object({
          name: z.string().trim().min(1, "v.variantName").max(30),
          options: z.array(z.string().trim().min(1).max(30)).min(1, "v.variantOption").max(20),
        }),
      )
      .max(3, "v.maxVariants"),
    status: z.enum(["active", "draft", "archived"]),
    tags: z.array(z.string().trim().toLowerCase().max(30)).max(10),
  })
  .refine((p) => !p.compareAtPrice || p.compareAtPrice > p.price, { message: "v.compareAt", path: ["compareAtPrice"] });

export const productQuerySchema = z.object({
  q: z.string().max(100).optional(),
  category: z.string().max(60).optional(),
  shop: objectId.optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  sort: z.enum(["recent", "popular", "price_asc", "price_desc", "rating"]).catch("recent"),
  page: z.coerce.number().int().min(1).max(500).catch(1),
  limit: z.coerce.number().int().min(1).max(48).catch(24),
});

/* ---------- Social ---------- */

export const postSchema = z
  .object({
    caption: z.string().trim().max(2200, "v.captionMax"),
    media: z
      .array(z.object({ url: mediaUrl, kind: z.enum(["image", "video"]), poster: mediaUrl.optional() }))
      .min(1, "v.addMedia")
      .max(10, "v.maxMedia"),
    products: z.array(objectId).max(5, "v.maxProducts"),
  })
  .refine((p) => p.media.every((m) => m.kind === "image") || p.media.length === 1, { message: "v.oneVideo", path: ["media"] });

export const commentSchema = z.object({
  body: z.string().trim().min(1, "v.commentEmpty").max(500, "v.max500"),
  parentId: objectId.optional().nullable(),
});

/* ---------- Messaging ---------- */

export const startConversationSchema = z.object({ userId: objectId });

export const messageSchema = z
  .object({
    body: z.string().trim().max(1000, "v.max1000"),
    productId: objectId.optional().nullable(),
  })
  .refine((m) => m.body.length > 0 || m.productId, { message: "v.messageEmpty", path: ["body"] });

/* ---------- Commerce ---------- */

export const cartAddSchema = z.object({
  productId: objectId,
  variant: z.string().max(100).default(""),
  quantity: z.number().int().min(1).max(99).default(1),
});

export const cartUpdateSchema = z.object({
  itemId: objectId,
  quantity: z.number().int().min(1).max(99),
});

export const shippingSchema = z.object({
  fullName: z.string().trim().min(3, "v.fullName").max(80),
  phone: phoneDZ,
  wilaya: z.string().min(1, "v.chooseWilaya"),
  commune: z.string().trim().min(2, "v.commune").max(60),
  address: z.string().trim().max(200),
  deliveryType: z.enum(["home", "desk"]),
  note: z.string().trim().max(300),
});

export const checkoutSchema = z
  .object({
    shipping: shippingSchema,
    paymentMethod: z.enum(["cod", "wallet"]),
  })
  .refine((c) => c.shipping.deliveryType === "desk" || c.shipping.address.length >= 5, {
    message: "v.addressHome",
    path: ["shipping", "address"],
  });

export const orderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(300).optional(),
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1, "v.chooseRating").max(5),
  comment: z.string().trim().max(1000),
});

/* ---------- Wallet (development mode) ---------- */

export const topupSchema = z.object({
  amount: z.number({ error: "v.amountRequired" }).int("v.invalid").min(500, "v.min500").max(200_000, "v.max200k"),
  method: z.enum(["edahabia", "cib", "baridimob"]),
});

export const withdrawSchema = z.object({
  amount: z.number({ error: "v.amountRequired" }).int("v.invalid").min(1000, "v.min1000").max(500_000, "v.max500k"),
  method: z.enum(["ccp", "baridimob", "bank"]),
  accountHolder: z.string().trim().min(3, "v.holder").max(80),
  accountNumber: z
    .string()
    .transform((v) => v.replace(/\s/g, ""))
    .refine((v) => /^\d{8,20}$/.test(v), "v.accountNumber"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type ShopInput = z.infer<typeof shopSchema>;
export type ProductInput = z.infer<typeof productSchema>;
export type ProductQuery = z.infer<typeof productQuerySchema>;
export type PostInput = z.infer<typeof postSchema>;
export type CheckoutInput = z.infer<typeof checkoutSchema>;

import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

export const ROLES = ["customer", "seller", "admin"] as const;
export type Role = (typeof ROLES)[number];

const userSchema = new Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      minlength: 3,
      maxlength: 24,
      match: /^[a-z0-9_.]+$/,
    },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 120 },
    passwordHash: { type: String, required: true, select: false },
    displayName: { type: String, required: true, trim: true, maxlength: 50 },
    avatar: { type: String, default: "" },
    bio: { type: String, default: "", maxlength: 160 },
    role: { type: String, enum: ROLES, default: "customer", index: true },
    phone: { type: String, default: "" },
    wilaya: { type: String, default: "" },
    followersCount: { type: Number, default: 0, min: 0 },
    followingCount: { type: Number, default: 0, min: 0 },
    postsCount: { type: Number, default: 0, min: 0 },
    /** Incremented to invalidate every existing session (password change/reset). */
    tokenVersion: { type: Number, default: 0 },
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
  },
  { timestamps: true },
);

userSchema.index({ displayName: "text", username: "text", bio: "text" });

export type UserDoc = InferSchemaType<typeof userSchema>;
export const User = (models.User as Model<UserDoc>) || model<UserDoc>("User", userSchema);

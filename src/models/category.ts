import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

const categorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 40 },
    /** Arabic name shown when the interface is in Arabic. */
    nameAr: { type: String, default: "", trim: true, maxlength: 40 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    icon: { type: String, default: "tag" },
    image: { type: String, default: "" },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export type CategoryDoc = InferSchemaType<typeof categorySchema>;
export const Category = (models.Category as Model<CategoryDoc>) || model<CategoryDoc>("Category", categorySchema);

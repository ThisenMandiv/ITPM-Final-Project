import mongoose from "mongoose";

const sportsItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 140,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    seller: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    sellerPhone: {
      type: String,
      trim: true,
      maxlength: 20,
      default: "",
    },
    location: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    condition: {
      type: String,
      enum: ["New", "Like New", "Used"],
      default: "Used",
    },
    image: {
      type: String,
      trim: true,
      default:
        "https://images.unsplash.com/photo-1517649763962-0c623066013b?w=400&q=80",
    },
    status: {
      type: String,
      enum: ["pending", "published", "rejected"],
      default: "pending",
    },
    submittedBy: {
      type: String,
      trim: true,
      maxlength: 40,
    },
    reviewMessage: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

sportsItemSchema.index({ status: 1, createdAt: -1 });
sportsItemSchema.index({ submittedBy: 1, status: 1, updatedAt: -1 });
sportsItemSchema.index({ condition: 1, status: 1, createdAt: -1 });

const SportsItem = mongoose.model("SportsItem", sportsItemSchema);
export default SportsItem;

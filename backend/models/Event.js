import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    category: {
      type: String,
      enum: ["Workshop", "Seminar", "Sports", "Music", "Meetup", "Other"],
      default: "Other",
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
      validate: {
        validator: function validateEndDate(value) {
          if (!this.startDate || !value) return true;
          const startDateOnly = new Date(this.startDate);
          const endDateOnly = new Date(value);
          startDateOnly.setHours(0, 0, 0, 0);
          endDateOnly.setHours(0, 0, 0, 0);
          return endDateOnly >= startDateOnly;
        },
        message: "endDate cannot be before startDate",
      },
    },
    location: {
      venue: { type: String, trim: true, maxlength: 120 },
      address: { type: String, trim: true, maxlength: 200 },
      city: { type: String, trim: true, maxlength: 80 },
      country: { type: String, trim: true, maxlength: 80 },
      isOnline: { type: Boolean, default: false },
      meetingLink: { type: String, trim: true, maxlength: 300 },
    },
    organizerName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    price: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentDetails: {
      accountName: {
        type: String,
        trim: true,
        maxlength: 120,
        default: "",
      },
      bankName: {
        type: String,
        trim: true,
        maxlength: 120,
        default: "",
      },
      accountNumber: {
        type: String,
        trim: true,
        maxlength: 40,
        default: "",
      },
    },
    capacity: {
      type: Number,
      required: true,
      min: 1,
    },
    registeredCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ["draft", "pending", "published", "rejected", "cancelled", "completed"],
      default: "draft",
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
    tags: {
      type: [String],
      default: [],
    },
    imageUrl: {
      type: String,
      trim: true,
      maxlength: 300,
    },
  },
  {
    timestamps: true,
  }
);

eventSchema.index({ status: 1, endDate: 1 });
eventSchema.index({ category: 1, status: 1, startDate: 1 });
eventSchema.index({ submittedBy: 1, status: 1, updatedAt: -1 });
eventSchema.index({ status: 1, startDate: 1 });

const Event = mongoose.model("Event", eventSchema);
export default Event;
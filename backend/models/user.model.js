import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
    },
    phone: {
      type: String,
      default: '',
    },
    bio: {
      type: String,
      default: '',
    },
    profilePicture: {
      type: String,
      default: '',
    },
    role: {
      type: String,
      enum: ['user', 'admin', 'superadmin', 'buyer', 'seller', 'both'],
      default: 'user',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    savedSearchFilters: [
      {
        name: { type: String },
        category: { type: String },
        condition: { type: String, default: '' },
        minPrice: { type: Number },
        maxPrice: { type: Number },
        keyword: { type: String },
        sort: { type: String, default: 'newest' },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

// ─── Profile Strength Virtual ───────────────────────────────────────────────
// Each of 5 fields = 20%
userSchema.virtual('profileStrength').get(function () {
  const fields = [
    { key: 'name', label: 'Name', filled: !!this.name },
    { key: 'email', label: 'Email', filled: !!this.email },
    { key: 'phone', label: 'Phone Number', filled: !!this.phone },
    { key: 'profilePicture', label: 'Profile Picture', filled: !!this.profilePicture },
    { key: 'bio', label: 'Bio', filled: !!this.bio },
  ];

  const filledCount = fields.filter((f) => f.filled).length;
  const percentage = Math.round((filledCount / fields.length) * 100);

  return {
    percentage,
    fields,
    filledCount,
    totalFields: fields.length,
  };
});

userSchema.set('toJSON', { virtuals: true });
userSchema.set('toObject', { virtuals: true });

export default mongoose.models.User || mongoose.model('User', userSchema);

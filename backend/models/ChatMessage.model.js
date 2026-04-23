import mongoose from 'mongoose';

const ChatMessageSchema = new mongoose.Schema(
  {
    roomId: { type: String, required: true, index: true },
    productId: { type: String, required: true, index: true },
    senderId: { type: String, required: true },
    text: { type: String, trim: true, maxlength: 2000 },
    messageType: { type: String, enum: ['text', 'image', 'audio'], default: 'text' },
    fileUrl: { type: String }
  },
  { timestamps: true }
);

ChatMessageSchema.index({ roomId: 1, createdAt: 1 });

export default mongoose.models.ChatMessage || mongoose.model('ChatMessage', ChatMessageSchema);

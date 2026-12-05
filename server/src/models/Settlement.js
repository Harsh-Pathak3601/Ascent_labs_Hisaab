import mongoose from 'mongoose';

const settlementSchema = new mongoose.Schema(
  {
    squadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Squad',
      required: true,
    },
    fromUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    toUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amount: {
      type: Number,
      required: [true, 'Settlement amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'disputed', 'cancelled'],
      default: 'pending',
    },
    paymentMethod: {
      type: String,
      trim: true,
      default: '',
    },
    note: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    settledAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

settlementSchema.index({ squadId: 1, createdAt: -1 });
settlementSchema.index({ fromUser: 1, status: 1 });
settlementSchema.index({ toUser: 1, status: 1 });

export const Settlement = mongoose.model('Settlement', settlementSchema);

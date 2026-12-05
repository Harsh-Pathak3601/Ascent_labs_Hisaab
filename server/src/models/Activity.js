import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    squadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Squad',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    actionType: {
      type: String,
      enum: [
        'squad_created',
        'squad_updated',
        'member_joined',
        'member_added',
        'member_removed',
        'member_left',
        'member_role_changed',
        'expense_added',
        'expense_updated',
        'expense_deleted',
        'settlement_recorded',
        'settlement_updated',
      ],
      required: true,
    },
    relatedEntityId: {
      type: mongoose.Schema.Types.ObjectId,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

activitySchema.index({ squadId: 1, createdAt: -1 });
activitySchema.index({ userId: 1 });

export const Activity = mongoose.model('Activity', activitySchema);

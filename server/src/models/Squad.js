import mongoose from 'mongoose';

const squadMemberSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: ['owner', 'admin', 'member'],
      default: 'member',
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
    membershipStatus: {
      type: String,
      enum: ['active', 'pending', 'left'],
      default: 'active',
    },
  },
  { _id: false }
);

const squadSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Squad name is required'],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    image: {
      type: String,
      default: '',
    },
    inviteCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    members: {
      type: [squadMemberSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

squadSchema.index({ 'members.userId': 1 });
squadSchema.index({ createdBy: 1 });

export const Squad = mongoose.model('Squad', squadSchema);

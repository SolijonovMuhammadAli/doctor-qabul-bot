import { Schema, model, Document } from 'mongoose';

export type UserStatus = 'WAITING_PHONE' | 'WAITING_CHECK' | 'WAITING_APPROVE' | 'APPROVED';

export interface IUser extends Document {
  telegramId: number;
  phone?: string;
  status: UserStatus;
  createdAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    telegramId: { type: Number, required: true, unique: true },
    phone: { type: String },
    status: {
      type: String,
      enum: ['WAITING_PHONE', 'WAITING_CHECK', 'WAITING_APPROVE', 'APPROVED'],
      default: 'WAITING_PHONE',
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const User = model<IUser>('User', UserSchema);

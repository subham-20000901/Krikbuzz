import { Schema, model } from 'mongoose';
import { ROLES } from '../constants/cricket.js';

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    // Never returned by default queries; authService explicitly selects it on login.
    password: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ROLES,
      default: 'fan',
      index: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const User = model('User', userSchema);

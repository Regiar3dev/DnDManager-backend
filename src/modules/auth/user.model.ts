import { Schema, model } from 'mongoose';

export enum UserRole {
  User = 'user',
  Admin = 'admin',
}

const userSchema = new Schema(
  {
    firebaseId: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String, select: false },
    email: { type: String, required: true, unique: true, lowercase: true },
    displayName: { type: String, required: true },
    role: { type: [String], enum: Object.values(UserRole), default: [UserRole.User] },
  },
  { timestamps: true }
);

export const UserModel = model('User', userSchema);

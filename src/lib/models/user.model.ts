import type { UserRole } from '../types';

export interface UserDocument {
  _id?: string;
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  passwordHash: string;
  photoUrl?: string;
  busId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  photoUrl?: string;
  busId?: string;
}

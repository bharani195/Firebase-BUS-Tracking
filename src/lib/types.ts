export type UserRole = 'student' | 'driver' | 'admin';

export interface User {
  uid: string;
  email: string | null;
  name: string;
  role: UserRole;
  photoUrl?: string;
  isAbsent?: boolean; // For students
  busId?: string; // For drivers
}

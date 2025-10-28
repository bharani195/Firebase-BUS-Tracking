
import { cookies } from 'next/headers';
import { verifyAuthToken } from './jwt';
import { getUserByUid } from './services/user.service';
import type { User } from './types';

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('session')?.value;

  if (!sessionCookie) {
    return null;
  }

  const payload = verifyAuthToken(sessionCookie);
  if (!payload) {
    return null;
  }

  const user = await getUserByUid(payload.uid);

  if (!user) {
    console.warn(`Session token is valid but user ${payload.uid} was not found in MongoDB.`);
    return null;
  }

  return {
    uid: user.uid,
    name: user.name,
    email: user.email,
    role: user.role,
    photoUrl: user.photoUrl,
    busId: user.busId,
  };
}

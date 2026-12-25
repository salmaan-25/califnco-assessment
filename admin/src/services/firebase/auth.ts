import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './config';
import type { UserProfile } from '../../types';

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  return snap.data() as UserProfile;
}

export async function signInAdmin(email: string, password: string): Promise<UserProfile> {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  const profile = await fetchUserProfile(credential.user.uid);

  if (!profile || profile.role !== 'Admin') {
    await signOut(auth);
    throw new Error('Access denied. This account does not have Admin privileges.');
  }

  return profile;
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

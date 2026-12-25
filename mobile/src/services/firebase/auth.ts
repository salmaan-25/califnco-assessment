import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { auth, db } from './config';
import type { UserProfile } from '../../types';

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  return snap.data() as UserProfile;
}

export async function loginUser(email: string, password: string): Promise<UserProfile> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  const profile = await getUserProfile(cred.user.uid);
  if (!profile) {
    throw new Error('User profile not found in Firestore. Please contact support.');
  }
  return profile;
}

export async function registerCustomer(params: {
  name: string;
  email: string;
  phone: string;
  password: string;
}): Promise<UserProfile> {
  const cred = await createUserWithEmailAndPassword(auth, params.email.trim(), params.password);
  const batch = writeBatch(db);

  const userData = {
    uid: cred.user.uid,
    name: params.name.trim(),
    email: params.email.trim().toLowerCase(),
    phone: params.phone.trim(),
    role: 'Customer' as const,
    createdAt: serverTimestamp(),
  };

  batch.set(doc(db, 'users', cred.user.uid), userData);
  await batch.commit();

  return userData as unknown as UserProfile;
}

export async function registerDealer(params: {
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  address: string;
  password: string;
}): Promise<UserProfile> {
  const cred = await createUserWithEmailAndPassword(auth, params.email.trim(), params.password);
  const batch = writeBatch(db);

  const userData = {
    uid: cred.user.uid,
    name: params.contactName.trim(),
    businessName: params.businessName.trim(),
    email: params.email.trim().toLowerCase(),
    phone: params.phone.trim(),
    role: 'Dealer' as const,
    dealerStatus: 'pending' as const,
    createdAt: serverTimestamp(),
  };

  batch.set(doc(db, 'users', cred.user.uid), userData);
  batch.set(doc(db, 'dealerApplications', cred.user.uid), {
    id: cred.user.uid,
    userId: cred.user.uid,
    businessName: params.businessName.trim(),
    contactName: params.contactName.trim(),
    phone: params.phone.trim(),
    email: params.email.trim().toLowerCase(),
    address: params.address.trim(),
    status: 'pending',
    createdAt: serverTimestamp(),
  });

  await batch.commit();
  return userData as unknown as UserProfile;
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

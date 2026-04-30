import {
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  updatePassword as fbUpdatePassword,
  type User,
} from "firebase/auth";
import { doc, updateDoc } from "firebase/firestore";
import { firebaseAuth, firestore } from "./firebase";

export async function signIn(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(firebaseAuth(), email, password);
  return cred.user;
}

export async function signOut(): Promise<void> {
  await fbSignOut(firebaseAuth());
}

/**
 * Self-service password change. Called by the mandatory first-login modal
 * AND by users wishing to change their password later.
 *
 * Sets `accounts/{uid}.passwordChanged = true` so the modal does not re-trigger.
 */
export async function changeOwnPassword(newPassword: string): Promise<void> {
  const auth = firebaseAuth();
  const user = auth.currentUser;
  if (!user) throw new Error("Not signed in.");
  await fbUpdatePassword(user, newPassword);
  await updateDoc(doc(firestore(), "accounts", user.uid), {
    passwordChanged: true,
  });
}

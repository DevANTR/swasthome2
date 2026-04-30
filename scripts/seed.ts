/**
 * Seeds the Super Admin account.
 *
 * Run with: `npm run seed`
 *
 * Requires GOOGLE_APPLICATION_CREDENTIALS to point at a service-account JSON
 * for the target Firebase project (or run inside an environment where ADC is
 * already configured).
 *
 * Idempotent: if the account already exists in Firebase Auth, the script
 * exits without creating a duplicate. The default password is `Admin@1234`
 * — the admin must change it on first login (passwordChanged is set false).
 */
import { applicationDefault, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

// MIRROR of types/roles.ts. Keep in sync.
const SUPER_ADMIN_EMAIL = "admin@swasthomeo.com";
const SUPER_ADMIN_PASSWORD = "Admin@1234";
const SUPER_ADMIN_NAME = "Super Admin";
const ADMIN_ROLE_TOKEN = "swh_steward_5x";

async function main() {
  initializeApp({ credential: applicationDefault() });
  const auth = getAuth();
  const db = getFirestore();

  let uid: string;
  try {
    const existing = await auth.getUserByEmail(SUPER_ADMIN_EMAIL);
    uid = existing.uid;
    console.log(
      `[seed] Super Admin already exists in Firebase Auth (uid=${uid}). Skipping Auth creation.`,
    );
  } catch {
    const created = await auth.createUser({
      email: SUPER_ADMIN_EMAIL,
      password: SUPER_ADMIN_PASSWORD,
      displayName: SUPER_ADMIN_NAME,
    });
    uid = created.uid;
    console.log(`[seed] Created Super Admin in Firebase Auth (uid=${uid}).`);
  }

  const accountRef = db.doc(`accounts/${uid}`);
  const snap = await accountRef.get();
  if (snap.exists) {
    console.log("[seed] accounts/{uid} already exists. Leaving as-is.");
  } else {
    await accountRef.set({
      email: SUPER_ADMIN_EMAIL,
      role: ADMIN_ROLE_TOKEN,
      name: SUPER_ADMIN_NAME,
      passwordChanged: false,
      createdAt: FieldValue.serverTimestamp(),
      createdBy: "seed-script",
    });
    console.log("[seed] Wrote accounts/{uid} for Super Admin.");
  }

  console.log("");
  console.log("=== Seed complete ===");
  console.log(`Email:    ${SUPER_ADMIN_EMAIL}`);
  console.log(`Password: ${SUPER_ADMIN_PASSWORD}  (change immediately on first login)`);
  console.log(`UID:      ${uid}`);
}

main().catch((err) => {
  console.error("[seed] Failed:", err);
  process.exit(1);
});

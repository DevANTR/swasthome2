import "@testing-library/jest-dom/vitest";

// Polyfill: Web Crypto subtle.digest is available in jsdom via Node's crypto webcrypto.
import { webcrypto } from "node:crypto";
if (!globalThis.crypto) {
  // @ts-expect-error - assigning Node's webcrypto to satisfy lib/hash.ts in tests
  globalThis.crypto = webcrypto;
}

import { describe, expect, it } from "vitest";
import { defaultPinHash, isValidPinFormat, sha256Hex } from "./hash";

describe("sha256Hex", () => {
  it("matches the well-known vector for the empty string", async () => {
    // sha256("") = e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
    expect(await sha256Hex("")).toBe(
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    );
  });

  it("matches the well-known vector for the default PIN '1234'", async () => {
    // sha256("1234") = 03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4
    expect(await sha256Hex("1234")).toBe(
      "03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4",
    );
  });

  it("defaultPinHash returns the same as sha256Hex('1234')", async () => {
    expect(await defaultPinHash()).toBe(await sha256Hex("1234"));
  });

  it("returns different digests for different inputs", async () => {
    expect(await sha256Hex("1234")).not.toBe(await sha256Hex("4321"));
  });

  // The Cloud Functions DEFAULT_PIN_HASH constant must match the client.
  it("matches the server-side DEFAULT_PIN_HASH constant in functions/src/index.ts", async () => {
    const expected = "03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4";
    expect(await defaultPinHash()).toBe(expected);
  });
});

describe("isValidPinFormat", () => {
  it("accepts exactly 4 digits", () => {
    expect(isValidPinFormat("1234")).toBe(true);
    expect(isValidPinFormat("0000")).toBe(true);
  });
  it("rejects everything else", () => {
    expect(isValidPinFormat("123")).toBe(false);
    expect(isValidPinFormat("12345")).toBe(false);
    expect(isValidPinFormat("abcd")).toBe(false);
    expect(isValidPinFormat("12 4")).toBe(false);
    expect(isValidPinFormat("")).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { EmailSignInSchema, EmailSignUpSchema, PASSWORD_MIN_LENGTH } from "@/lib/schemas";

describe("EmailSignUpSchema", () => {
  const valid = { name: "Dev", email: "dev@example.com", password: "a".repeat(PASSWORD_MIN_LENGTH) };

  it("accepts a valid sign-up and trims name and email", () => {
    const result = EmailSignUpSchema.parse({ ...valid, name: "  Dev  ", email: " dev@example.com " });
    expect(result).toEqual(valid);
  });

  it("rejects a password shorter than the minimum", () => {
    const result = EmailSignUpSchema.safeParse({ ...valid, password: "short" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain(`${PASSWORD_MIN_LENGTH} characters`);
  });

  it("rejects an invalid email and a too-short name", () => {
    expect(EmailSignUpSchema.safeParse({ ...valid, email: "not-an-email" }).success).toBe(false);
    expect(EmailSignUpSchema.safeParse({ ...valid, name: "D" }).success).toBe(false);
  });
});

describe("EmailSignInSchema", () => {
  it("needs an email and a non-empty password", () => {
    expect(EmailSignInSchema.safeParse({ email: "dev@example.com", password: "x" }).success).toBe(true);
    expect(EmailSignInSchema.safeParse({ email: "dev@example.com", password: "" }).success).toBe(false);
    expect(EmailSignInSchema.safeParse({ password: "secret123" }).success).toBe(false);
  });
});

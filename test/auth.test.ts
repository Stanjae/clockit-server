import { randomUUID } from "node:crypto";
import { afterAll, expect, it, vi } from "vitest";
import request from "supertest";
import "../scripts/check-test-db.js";
import { app } from "../src/app.js";
import { env } from "../src/config/env.js";
import { pool } from "../src/db/index.js";
import { auth } from "../src/lib/auth.js";

vi.mock("../src/shared/email-templates/index.js", () => ({
  sendVerificationEmail: vi.fn(),
}));

const email = `${randomUUID()}@example.test`;
const password = "test-password-123";

afterAll(async () => {
  try {
    await pool.query('DELETE FROM "user" WHERE email = $1', [email]);
  } finally {
    await pool.end();
  }
});

it("signs up, signs in, and revokes the session on sign-out", async () => {
  const signUp = await request(app)
    .post("/api/auth/sign-up/email")
    .set("Origin", env.WEB_ORIGIN)
    .send({ name: "Test User", email, password });

  expect(signUp.status).toBe(200);
  expect(signUp.body.user.email).toBe(email);

  await pool.query('UPDATE "user" SET email_verified = true WHERE email = $1', [email]);

  const invalidPassword = await request(app)
    .post("/api/auth/sign-in/email")
    .set("Origin", env.WEB_ORIGIN)
    .send({ email, password: "incorrect-password" });
  expect(invalidPassword.status).toBe(401);

  const untrustedOrigin = await request(app)
    .post("/api/auth/sign-in/email")
    .set("Origin", "https://untrusted.example")
    .send({ email, password });
  expect(untrustedOrigin.status).toBe(403);

  const signIn = await request(app)
    .post("/api/auth/sign-in/email")
    .set("Origin", env.WEB_ORIGIN)
    .send({ email, password });
  expect(signIn.status).toBe(200);
  expect(signIn.body.user.email).toBe(email);
  expect(signIn.body.token).toBeTruthy();
  expect(signIn.body.hasCreatedOrganization).toBe(false);

  const cookies: unknown = signIn.headers["set-cookie"];
  expect(Array.isArray(cookies)).toBe(true);
  if (!Array.isArray(cookies)) {
    throw new Error("Sign-in did not set a session cookie");
  }
  const sessionCookie = cookies.find(
    (cookie): cookie is string =>
      typeof cookie === "string" && cookie.includes("session_token="),
  );
  expect(sessionCookie).toBeDefined();
  if (!sessionCookie) {
    throw new Error("Sign-in did not set a session cookie");
  }
  expect(sessionCookie.toLowerCase().includes("httponly")).toBe(true);
  const cookie = sessionCookie.split(";")[0];

  const session = await request(app).get("/api/auth/get-session").set("Cookie", cookie);
  expect(session.status).toBe(200);
  expect(session.body.user.email).toBe(email);
  expect(session.body.hasCreatedOrganization).toBe(false);

  await pool.query(
    'INSERT INTO "organizations" ("name", "slug", "timezone", "user_id", "organization_type", "industry", "country") VALUES ($1, $2, $3, $4, $5, $6, $7)',
    ["Test Organization", randomUUID(), "UTC", session.body.user.id, "Company", "Technology", "US"],
  );
  const sessionWithOrganization = await request(app)
    .get("/api/auth/get-session")
    .set("Cookie", cookie);
  expect(sessionWithOrganization.status).toBe(200);
  expect(sessionWithOrganization.body.hasCreatedOrganization).toBe(true);

  const signInWithOrganization = await auth.api.signInEmail({
    body: { email, password },
  });
  expect(signInWithOrganization).toMatchObject({ hasCreatedOrganization: true });

  const signOut = await request(app)
    .post("/api/auth/sign-out")
    .set("Origin", env.WEB_ORIGIN)
    .set("Cookie", cookie);
  expect(signOut.status).toBe(200);

  const revokedSession = await request(app)
    .get("/api/auth/get-session")
    .set("Cookie", cookie);
  expect(revokedSession.status).toBe(200);
  expect(revokedSession.body).toBeNull();
});

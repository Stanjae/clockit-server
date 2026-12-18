import express, { type Express } from "express";
import { drizzle } from "drizzle-orm/node-postgres";
import type { PoolClient } from "pg";
import request from "supertest";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import "../scripts/check-test-db.js";
import { pool } from "../src/db/index.js";
import * as schema from "../src/db/schema/index.js";

let client: PoolClient;
let app: Express;

beforeAll(async () => {
  client = await pool.connect();
  await client.query(`
    CREATE TEMP TABLE subscription_plans (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      code text NOT NULL,
      name text NOT NULL,
      description text,
      amount integer NOT NULL DEFAULT 0,
      currency text NOT NULL DEFAULT 'NGN',
      billing_interval text NOT NULL DEFAULT 'monthly',
      included_employees integer NOT NULL DEFAULT 10,
      extra_employee_amount integer NOT NULL DEFAULT 0,
      max_employees integer,
      max_admins integer,
      max_offices integer,
      features jsonb NOT NULL DEFAULT '{}',
      is_active boolean NOT NULL DEFAULT true,
      sort_order integer NOT NULL DEFAULT 0,
      is_custom_pricing boolean NOT NULL DEFAULT false,
      is_public boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TEMP TABLE organizations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id text NOT NULL
    );
    CREATE TEMP TABLE organization_subscriptions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id),
      plan_id uuid NOT NULL REFERENCES subscription_plans(id),
      status text NOT NULL
    );
    INSERT INTO subscription_plans (code, name)
      VALUES ('OWNER', 'Owner'), ('OTHER', 'Other'), ('TRIAL', 'Trial'), ('NONE', 'None');
    INSERT INTO organizations (id, user_id) VALUES
      ('00000000-0000-0000-0000-000000000001', 'owner'),
      ('00000000-0000-0000-0000-000000000002', 'owner'),
      ('00000000-0000-0000-0000-000000000003', 'other');
    INSERT INTO organization_subscriptions (organization_id, plan_id, status)
      SELECT '00000000-0000-0000-0000-000000000002', id, 'active'
      FROM subscription_plans WHERE code = 'OWNER';
    INSERT INTO organization_subscriptions (organization_id, plan_id, status)
      SELECT '00000000-0000-0000-0000-000000000001', id, 'active'
      FROM subscription_plans WHERE code = 'OWNER';
    INSERT INTO organization_subscriptions (organization_id, plan_id, status)
      SELECT '00000000-0000-0000-0000-000000000003', id, 'active'
      FROM subscription_plans WHERE code = 'OTHER';
    INSERT INTO organization_subscriptions (organization_id, plan_id, status)
      SELECT '00000000-0000-0000-0000-000000000001', id, 'pending'
      FROM subscription_plans WHERE code = 'OTHER';
    INSERT INTO organization_subscriptions (organization_id, plan_id, status)
      SELECT '00000000-0000-0000-0000-000000000001', id, 'trialing'
      FROM subscription_plans WHERE code = 'TRIAL';
  `);

  vi.doMock("../src/db/index.js", () => ({ db: drizzle(client, { schema }) }));
  vi.doMock("../src/lib/auth.js", () => ({
    auth: {
      api: {
        getSession: async ({ headers }: { headers: Headers }) => {
          const id = headers.get("x-test-user");
          if (id === "session-error") throw new Error("Session lookup failed");
          return id ? { user: { id }, session: {} } : null;
        },
      },
    },
  }));
  const { default: router } =
    await import("../src/modules/subscription-plans/plans.route.js");
  app = express();
  app.use("/subscription-plans", router);
});

afterAll(async () => {
  client?.release();
  await pool.end();
});

it("returns public plans without subscription information for anonymous users", async () => {
  const response = await request(app).get("/subscription-plans");
  expect(response.status).toBe(200);
  expect(response.body.data).toHaveLength(4);
  for (const plan of response.body.data) {
    expect(plan).not.toHaveProperty("hasActiveSubscription");
  }
});

it("checks active subscriptions across the signed-in owner's organizations only", async () => {
  const response = await request(app)
    .get("/subscription-plans")
    .set("x-test-user", "owner");
  expect(response.status).toBe(200);
  expect(response.body.data).toHaveLength(4);
  expect(response.body.data).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ code: "OWNER", hasActiveSubscription: true }),
      expect.objectContaining({ code: "OTHER", hasActiveSubscription: false }),
      expect.objectContaining({ code: "TRIAL", hasActiveSubscription: false }),
      expect.objectContaining({ code: "NONE", hasActiveSubscription: false }),
    ]),
  );

  const other = await request(app)
    .get("/subscription-plans")
    .set("x-test-user", "other");
  expect(other.status).toBe(200);
  expect(other.body.data).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ code: "OWNER", hasActiveSubscription: false }),
      expect.objectContaining({ code: "OTHER", hasActiveSubscription: true }),
    ]),
  );
});

it("does not treat a failed session lookup as an anonymous request", async () => {
  const response = await request(app)
    .get("/subscription-plans")
    .set("x-test-user", "session-error");
  expect(response.status).toBe(500);
});

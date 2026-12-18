import { randomUUID } from "node:crypto";
import express, { type Express, type NextFunction, type Request, type Response } from "express";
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
    CREATE TEMP TABLE roles_and_permissions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      slug text NOT NULL UNIQUE
    );
    CREATE TEMP TABLE organizations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name text NOT NULL,
      slug text NOT NULL CONSTRAINT organizations_slug_unique UNIQUE,
      timezone text NOT NULL,
      logo text,
      description text,
      organization_type text NOT NULL,
      phone text,
      email text UNIQUE,
      country text NOT NULL,
      industry text NOT NULL,
      status text DEFAULT 'pending',
      user_id text NOT NULL,
      created_at timestamp NOT NULL DEFAULT now(),
      updated_at timestamp NOT NULL DEFAULT now()
    );
    CREATE TEMP TABLE organization_memberships (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      user_id text NOT NULL CHECK (user_id <> 'membership-failure'),
      role_id uuid REFERENCES roles_and_permissions(id),
      status text,
      joined_at timestamp NOT NULL DEFAULT now(),
      created_at timestamp NOT NULL DEFAULT now(),
      updated_at timestamp NOT NULL DEFAULT now()
    );
    INSERT INTO roles_and_permissions (slug) VALUES ('owner');
  `);

  vi.doMock("../src/db/index.js", () => ({ db: drizzle(client, { schema }) }));
  vi.doMock("../src/middleware/authentication-middleware.js", () => ({
    authenticate: (req: Request, res: Response, next: NextFunction) => {
      const id = req.get("x-test-user");
      if (!id) return res.status(401).json({ success: false });
      Object.defineProperty(req, "auth", { value: { user: { id } } });
      next();
    },
  }));
  vi.doMock("../src/middleware/authorization.middleware.js", () => ({
    authorizeSystemAdmins: (req: Request, res: Response, next: NextFunction) => {
      if (req.get("x-test-admin") !== "true") return res.status(403).json({ success: false });
      next();
    },
  }));
  const { default: router } = await import("../src/modules/organizations/organization.route.js");
  const { errorHandler } = await import("../src/middleware/error-handler.js");
  app = express();
  app.use(express.json());
  app.use("/organizations", router);
  app.use(errorHandler);
});

afterAll(async () => {
  client?.release();
  await pool.end();
});

it("validates and scopes CRUD operations to the creating system admin", async () => {
  const ownerId = randomUUID();
  const otherId = randomUUID();
  const create = { name: "First", slug: "first", timezone: "UTC", organizationType: "Company", industry: "Technology", country: "US" };
  const asOwner = { "x-test-user": ownerId, "x-test-admin": "true" };
  const asOther = { "x-test-user": otherId, "x-test-admin": "true" };

  expect((await request(app).post("/organizations").send(create)).status).toBe(401);
  expect((await request(app).post("/organizations").set("x-test-user", ownerId).send(create)).status).toBe(403);
  expect((await request(app).post("/organizations").set(asOwner).send({ ...create, slug: "Bad slug" })).status).toBe(400);
  expect((await request(app).post("/organizations").set(asOwner).send({ ...create, timezone: "not-a-zone" })).status).toBe(400);
  expect((await request(app).post("/organizations").set(asOwner).send({ ...create, country: "" })).status).toBe(400);

  const created = await request(app).post("/organizations").set(asOwner).send(create);
  expect(created.status).toBe(201);
  expect(created.body.data).toMatchObject({ ...create, userId: ownerId });
  const id: string = created.body.data.id;
  const membership = await client.query(
    `SELECT m.user_id, m.status, r.slug FROM organization_memberships m
     JOIN roles_and_permissions r ON r.id = m.role_id WHERE m.organization_id = $1`,
    [id],
  );
  expect(membership.rows).toEqual([{ user_id: ownerId, status: "active", slug: "owner" }]);
  expect((await request(app).post("/organizations").set(asOwner).send(create)).status).toBe(409);
  expect((await request(app).get(`/organizations/${id}`).set(asOwner)).status).toBe(200);
  expect((await request(app).get("/organizations/not-a-uuid").set(asOwner)).status).toBe(400);
  expect((await request(app).get(`/organizations/${id}`).set(asOther)).status).toBe(404);
  expect((await request(app).patch(`/organizations/${id}`).set(asOther).send({ name: "Stolen" })).status).toBe(404);
  expect((await request(app).delete(`/organizations/${id}`).set(asOther)).status).toBe(404);
  expect((await request(app).patch(`/organizations/${id}`).set(asOwner).send({})).status).toBe(400);
  expect((await request(app).patch(`/organizations/${id}`).set(asOwner).send({ userId: otherId })).status).toBe(400);

  const updated = await request(app).patch(`/organizations/${id}`).set(asOwner).send({ name: "Updated" });
  expect(updated.status).toBe(200);
  expect(updated.body.data).toMatchObject({ name: "Updated", userId: ownerId, slug: "first" });

  const second = await request(app).post("/organizations").set(asOwner).send({ ...create, slug: "second" });
  expect(second.status).toBe(201);
  expect((await request(app).patch(`/organizations/${id}`).set(asOwner).send({ slug: "second" })).status).toBe(409);
  expect((await request(app).delete(`/organizations/${id}`).set(asOwner)).status).toBe(200);
  expect((await request(app).get(`/organizations/${id}`).set(asOwner)).status).toBe(404);
  const afterDelete = await client.query("SELECT id FROM organization_memberships WHERE organization_id = $1", [id]);
  expect(afterDelete.rows).toHaveLength(0);
});

it("rolls back organization creation if the owner membership cannot be created", async () => {
  const response = await request(app).post("/organizations")
    .set({ "x-test-user": "membership-failure", "x-test-admin": "true" })
    .send({ name: "Failed", slug: "failed", timezone: "UTC", organizationType: "Company", industry: "Technology", country: "US" });
  expect(response.status).toBe(500);
  const result = await client.query("SELECT id FROM organizations WHERE slug = $1", ["failed"]);
  expect(result.rows).toHaveLength(0);
});

it("reports a missing owner role without creating an organization", async () => {
  await client.query("UPDATE roles_and_permissions SET slug = 'missing-owner' WHERE slug = 'owner'");
  const response = await request(app).post("/organizations")
    .set({ "x-test-user": randomUUID(), "x-test-admin": "true" })
    .send({ name: "No owner", slug: "no-owner", timezone: "UTC", organizationType: "Company", industry: "Technology", country: "US" });
  expect(response.status).toBe(500);
  expect(response.body.message).toMatch(/Owner role is not configured/);
  const result = await client.query("SELECT id FROM organizations WHERE slug = $1", ["no-owner"]);
  expect(result.rows).toHaveLength(0);
});

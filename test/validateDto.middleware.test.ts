import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { validateDto } from "../src/middleware/validateDto.middleware.js";

const app = express();
app.use(express.json());
app.post(
  "/items/:id",
  validateDto(z.object({ id: z.coerce.number().int().positive() }), "params"),
  validateDto(z.object({ page: z.coerce.number().int().positive() }), "query"),
  validateDto(z.object({ name: z.string().trim().min(1) })),
  (req, res) => {
    res.json({
      validated: res.locals.validated,
      original: { params: req.params, query: req.query, body: req.body },
    });
  },
);
app.post(
  "/async",
  validateDto(z.object({ value: z.string().refine(async (value) => value === "valid") })),
  (_req, res) => {
    res.sendStatus(204);
  },
);
app.use(express.text());
app.post(
  "/failure",
  validateDto(z.string().refine(async () => {
    throw new Error("Refinement failed");
  })),
  (_req, res) => {
    res.sendStatus(204);
  },
);
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  res.status(500).json({ message: err.message });
});

describe("validateDto", () => {
  it("preserves parsed values from multiple sources without changing the request", async () => {
    const response = await request(app)
      .post("/items/12?page=2")
      .send({ name: "  Clockit  ", extra: "ignored" });

    expect(response.status).toBe(200);
    expect(response.body.validated).toEqual({
      params: { id: 12 },
      query: { page: 2 },
      body: { name: "Clockit" },
    });
    expect(response.body.original).toEqual({
      params: { id: "12" },
      query: { page: "2" },
      body: { name: "  Clockit  ", extra: "ignored" },
    });
  });

  it.each([
    ["/items/nope?page=2", { name: "Clockit" }, "id"],
    ["/items/12?page=nope", { name: "Clockit" }, "page"],
    ["/items/12?page=2", { name: "" }, "name"],
  ])("returns field errors for invalid input at %s", async (url, body, field) => {
    const response = await request(app).post(url).send(body);

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      success: false,
      message: "Validation failed",
      errors: [expect.objectContaining({ field, message: expect.any(String) })],
    });
  });

  it("validates asynchronous refinements", async () => {
    const response = await request(app)
      .post("/async")
      .send({ value: "valid" });

    expect(response.status).toBe(204);
  });

  it("passes unexpected validation errors to the error handler", async () => {
    const response = await request(app)
      .post("/failure")
      .set("Content-Type", "text/plain")
      .send("valid");

    expect(response.status).toBe(500);
    expect(response.body.message).toBe("Refinement failed");
  });
});

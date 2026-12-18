import express from "express";
import { Readable } from "node:stream";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getSession: vi.fn() }));

vi.mock("../src/lib/auth.js", () => ({
  auth: { api: { getSession: mocks.getSession } },
}));
vi.mock("../src/config/cloudinary.config.js", () => ({
  default: { uploader: { upload_stream: vi.fn(), destroy: vi.fn() } },
}));
vi.mock("../src/config/env.js", () => ({ env: { NODE_ENV: "test" } }));
vi.mock("../src/shared/utils/logger.js", () => ({
  logger: { error: vi.fn() },
}));

import { errorHandler } from "../src/middleware/error-handler.js";
import uploadsRouter from "../src/modules/uploads/uploads.route.js";
import { MAX_FILE_SIZE } from "../src/modules/uploads/uploads.schema.js";
import UploadsService from "../src/modules/uploads/uploads.service.js";

const app = express();
app.use("/uploads", uploadsRouter);
app.use(errorHandler);

const csv = Buffer.from("name,email\nAda,ada@example.com\n");
const uploaded = { url: "https://example.com/file.csv", publicId: "file" };

beforeEach(() => {
  vi.restoreAllMocks();
  mocks.getSession.mockReset();
  mocks.getSession.mockResolvedValue({ user: { id: "user-1" }, session: {} });
});

describe("upload endpoint", () => {
  it("requires authentication before accepting files", async () => {
    mocks.getSession.mockResolvedValue(null);
    const upload = vi.spyOn(UploadsService, "uploadFiles");
    const response = await request(app)
      .post("/uploads")
      .attach("files", csv, { filename: "data.csv", contentType: "text/csv" });

    expect(response.status).toBe(401);
    expect(upload).not.toHaveBeenCalled();
  });

  it("uploads a single CSV and returns its URL", async () => {
    const upload = vi
      .spyOn(UploadsService, "uploadFiles")
      .mockResolvedValue([uploaded]);
    const response = await request(app)
      .post("/uploads")
      .attach("files", csv, { filename: "data.csv", contentType: "text/csv" });

    expect(response.status).toBe(201);
    expect(response.body.data.files).toEqual([uploaded]);
    expect(upload).toHaveBeenCalledWith(
      [expect.objectContaining({ originalname: "data.csv", buffer: csv })],
      "clockit/uploads",
    );
  });

  it("accepts multiple files", async () => {
    vi.spyOn(UploadsService, "uploadFiles").mockResolvedValue([
      uploaded,
      uploaded,
    ]);
    const response = await request(app)
      .post("/uploads")
      .attach("files", csv, { filename: "first.csv", contentType: "text/csv" })
      .attach("files", Buffer.from("%PDF-1.4\nexample"), {
        filename: "second.pdf",
        contentType: "application/pdf",
      });

    expect(response.status).toBe(201);
    expect(response.body.data.files).toHaveLength(2);
  });

  it("accepts an image with a matching file signature", async () => {
    vi.spyOn(UploadsService, "uploadFiles").mockResolvedValue([uploaded]);
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/a7sAAAAASUVORK5CYII=",
      "base64",
    );
    const response = await request(app)
      .post("/uploads")
      .attach("files", png, {
        filename: "image.png",
        contentType: "image/png",
      });

    expect(response.status).toBe(201);
  });

  it("rejects missing, spoofed, malformed and empty files", async () => {
    const upload = vi.spyOn(UploadsService, "uploadToCloudinary");
    const missing = await request(app).post("/uploads");
    const spoofed = await request(app)
      .post("/uploads")
      .attach("files", csv, { filename: "fake.png", contentType: "image/png" });
    const malformed = await request(app)
      .post("/uploads")
      .attach("files", Buffer.from('"unterminated'), {
        filename: "bad.csv",
        contentType: "text/csv",
      });
    const empty = await request(app)
      .post("/uploads")
      .attach("files", Buffer.alloc(0), {
        filename: "empty.csv",
        contentType: "text/csv",
      });
    const mixed = await request(app)
      .post("/uploads")
      .attach("files", csv, { filename: "data.csv", contentType: "text/csv" })
      .attach("files", csv, { filename: "fake.png", contentType: "image/png" });

    expect([
      missing.status,
      spoofed.status,
      malformed.status,
      empty.status,
      mixed.status,
    ]).toEqual([400, 400, 400, 400, 400]);
    expect(malformed.body.message).toContain("files.0: Unsupported or invalid file content");
    expect(upload).not.toHaveBeenCalled();
  });

  it("enforces file size and count limits", async () => {
    const upload = vi.spyOn(UploadsService, "uploadToCloudinary");
    const oversized = await request(app)
      .post("/uploads")
      .attach("files", Buffer.alloc(MAX_FILE_SIZE + 1), {
        filename: "large.csv",
        contentType: "text/csv",
      });
    let many = request(app).post("/uploads");
    for (let index = 0; index < 6; index++) {
      many = many.attach("files", csv, {
        filename: `${index}.csv`,
        contentType: "text/csv",
      });
    }
    const tooMany = await many;

    expect(oversized.status).toBe(413);
    expect(tooMany.status).toBe(400);
    expect(upload).not.toHaveBeenCalled();
  });

  it("accepts a file exactly at the size limit", async () => {
    const upload = vi.spyOn(UploadsService, "uploadToCloudinary")
      .mockResolvedValue({ ...uploaded, resourceType: "image" });
    const png = Buffer.alloc(MAX_FILE_SIZE);
    Buffer.from("89504e470d0a1a0a0000000d49484452", "hex").copy(png);
    const response = await request(app)
      .post("/uploads")
      .attach("files", png, {
        filename: "image.png",
        contentType: "image/png",
      });

    expect(response.status).toBe(201);
    expect(upload).toHaveBeenCalledOnce();
  });
});

describe("upload cleanup", () => {
  it("deletes earlier uploads with their resource type when a later upload fails", async () => {
    const failure = new Error("Cloudinary unavailable");
    vi.spyOn(UploadsService, "uploadToCloudinary")
      .mockResolvedValueOnce({ ...uploaded, resourceType: "raw" })
      .mockRejectedValueOnce(failure);
    const remove = vi
      .spyOn(UploadsService, "deleteFromCloudinary")
      .mockResolvedValue();
    const file: Express.Multer.File = {
      fieldname: "files",
      originalname: "data.csv",
      encoding: "7bit",
      mimetype: "text/csv",
      size: csv.length,
      buffer: csv,
      destination: "",
      filename: "",
      path: "",
      stream: Readable.from(csv),
    };
    const files = [file, file];

    await expect(UploadsService.uploadFiles(files, "folder")).rejects.toThrow(
      failure,
    );
    expect(remove).toHaveBeenCalledWith("file", "raw");
  });
});

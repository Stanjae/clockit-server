import { parse } from "csv-parse/sync";
import { fileTypeFromBuffer } from "file-type";
import { z } from "zod";

export const MAX_FILE_SIZE = 5 * 1024 * 1024;
export const MAX_FILES = 5;

const allowedTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "application/pdf",
]);

async function hasAllowedContent(file: {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
}) {
  try {
    const detected = await fileTypeFromBuffer(file.buffer);
    if (detected) {
      return allowedTypes.has(detected.mime) && detected.mime === file.mimetype;
    }

    if (
      file.mimetype !== "text/csv" ||
      !file.originalname.toLowerCase().endsWith(".csv")
    ) {
      return false;
    }

    const text = new TextDecoder("utf-8", { fatal: true }).decode(file.buffer);
    for (const character of text) {
      const code = character.charCodeAt(0);
      if ((code < 32 && code !== 9 && code !== 10 && code !== 13) || code === 127) {
        return false;
      }
    }
    let rowCount = 0;
    parse(text, {
      bom: true,
      skip_empty_lines: true,
      relax_column_count: true,
      on_record: () => {
        rowCount++;
        return null;
      },
    });
    return rowCount > 0;
  } catch {
    return false;
  }
}

const fileSchema = z
  .object({
    originalname: z.string().min(1),
    mimetype: z.string(),
    size: z.number().int().positive().max(MAX_FILE_SIZE),
    buffer: z.instanceof(Buffer),
  })
  .refine(hasAllowedContent, "Unsupported or invalid file content");

export const uploadFilesSchema = z.array(fileSchema).min(1).max(MAX_FILES);
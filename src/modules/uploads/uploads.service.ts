import cloudinary from "../../config/cloudinary.config.js";
import { AppError } from "../../middleware/error-handler.js";
import { logger } from "../../shared/utils/logger.js";
import type {} from "multer";
import { MAX_FILE_SIZE, uploadFilesSchema } from "./uploads.schema.js";

class UploadsService {
  static async uploadToCloudinary(
    file: Express.Multer.File,
    folder: string,
  ): Promise<UploadResult> {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: "auto",
        },
        (error, result) => {
          if (error || !result)
            return reject(error ?? new Error("Upload failed"));
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
            resourceType: result.resource_type,
          });
        },
      );

      stream.end(file.buffer);
    });
  }

  static async uploadFiles(files: Express.Multer.File[], folder: string) {
    if (files.some((file) => file.size > MAX_FILE_SIZE)) {
      throw new AppError(413, "File too large");
    }
    const validation = await uploadFilesSchema.safeParseAsync(files);
    if (!validation.success) {
      throw new AppError(
        400,
        validation.error.issues
          .map((issue) => ({
            field: ["files", ...issue.path].join("."),
            message: issue.message,
          }))
          .join(", "),
      );
    }
    const uploaded: UploadResult[] = [];

    try {
      for (const file of files) {
        uploaded.push(await this.uploadToCloudinary(file, folder));
      }
    } catch (error) {
      for (const file of uploaded) {
        try {
          await this.deleteFromCloudinary(file.publicId, file.resourceType);
        } catch (cleanupError) {
          logger.error("Failed to clean up uploaded file", {
            publicId: file.publicId,
            error: cleanupError,
          });
        }
      }
      throw error;
    }

    return uploaded.map(({ url, publicId }) => ({ url, publicId }));
  }

  static async deleteFromCloudinary(
    publicId: string,
    resourceType = "image",
  ): Promise<void> {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
    });
    if (result.result !== "ok" && result.result !== "not found") {
      throw new Error(`Failed to delete Cloudinary asset: ${result.result}`);
    }
  }
}
interface UploadResult {
  url: string;
  publicId: string;
  resourceType: string;
}

export default UploadsService;

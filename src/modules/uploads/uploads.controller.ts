import { asyncHandler } from "../../middleware/error-handler.js";
import { ApiResponse } from "../../shared/utils/api-response.js";
import UploadsService from "./uploads.service.js";

export const uploadFiles = asyncHandler(async (req, res) => {
  const files = Array.isArray(req.files) ? req.files : [];

  const uploaded = await UploadsService.uploadFiles(files, "clockit/uploads");
  ApiResponse.created(res, { files: uploaded }, "Files uploaded successfully");
});

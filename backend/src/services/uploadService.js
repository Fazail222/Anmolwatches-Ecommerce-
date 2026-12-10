import { cloudinary, isCloudinaryConfigured } from "../config/cloudinary.js";
import { AppError } from "../utils/AppError.js";

export const uploadImageBuffer = (buffer, { folder = "anmol-watches/products" } = {}) => {
  if (!isCloudinaryConfigured()) {
    throw new AppError(
      "Cloudinary is not configured on this server. Set CLOUDINARY_* env variables or attach image URLs directly.",
      503,
      "CLOUDINARY_NOT_CONFIGURED"
    );
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          if (process.env.NODE_ENV !== "test") {
            console.error("[Cloudinary Upload Error]:", error.message || error);
          }
          return reject(
            new AppError(
              error.message || "Failed to upload image to cloud storage",
              502,
              "UPLOAD_FAILED"
            )
          );
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
};

export const deleteCloudImage = async (publicId) => {
  if (!publicId || !isCloudinaryConfigured()) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch {
    // Best-effort cleanup; do not fail product deletion/archival on cloud cleanup errors
  }
};

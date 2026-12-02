const MAX_EDGE = 1600;
const QUALITY = 0.8;
const UPLOADABLE = ["image/jpeg", "image/png", "image/webp"];

const encode = (canvas, type) =>
  new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY));

// Returns a smaller copy of a photo for upload, or the original when it can't
// be read here or is already small. Re-encoding also drops embedded details
// such as the GPS position phones save inside photos.
export async function shrinkPhoto(file) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    let blob = await encode(canvas, "image/webp");
    if (blob?.type !== "image/webp") {
      // Browsers without WebP encoding (Safari): JPEG has no transparency, so
      // put white behind the photo.
      context.globalCompositeOperation = "destination-over";
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      blob = await encode(canvas, "image/jpeg");
    }
    if (!blob || (blob.size >= file.size && UPLOADABLE.includes(file.type)))
      return file;
    const name = file.name.replace(/\.[^.]*$/, "") || "photo";
    return new File(
      [blob],
      `${name}.${blob.type === "image/webp" ? "webp" : "jpg"}`,
      { type: blob.type },
    );
  } catch {
    return file;
  } finally {
    bitmap?.close();
  }
}

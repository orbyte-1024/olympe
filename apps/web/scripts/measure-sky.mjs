import sharp from "sharp";
import { fileURLToPath } from "node:url";

const imagePath = fileURLToPath(new URL("../public/images/inclusion-footer.webp", import.meta.url));
const width = 2000;
const height = 792;
const columns = 48;
const threshold = 40;
const { data, info } = await sharp(imagePath)
  .flatten({ background: "#000000" })
  .resize(width, height, { fit: "fill" })
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

if (info.width !== width || info.height !== height || info.channels < 3) {
  throw new Error(`Unexpected image data: ${info.width}x${info.height}, ${info.channels} channels`);
}

const sky = Array.from({ length: columns }, (_, column) => {
  const left = Math.floor((column * width) / columns);
  const right = Math.floor(((column + 1) * width) / columns);

  for (let y = 0; y < height; y += 1) {
    for (let x = left; x < right; x += 1) {
      const offset = (y * width + x) * info.channels;
      const luminance =
        0.2126 * (data[offset] ?? 0) +
        0.7152 * (data[offset + 1] ?? 0) +
        0.0722 * (data[offset + 2] ?? 0);
      if (luminance > threshold) return y;
    }
  }

  return height;
});

if (sky.length !== columns || sky.some((value) => value < 0 || value > height)) {
  throw new Error("Skyline measurement is outside the expected 48-column image bounds.");
}

console.log("export const SKY = [");
for (let index = 0; index < sky.length; index += 12) {
  console.log(`  ${sky.slice(index, index + 12).join(", ")},`);
}
console.log("];");

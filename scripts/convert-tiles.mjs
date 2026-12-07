import sharp from "sharp";
import { readdir, unlink } from "fs/promises";
import { join } from "path";

const targetDir = process.argv[2];
if (!targetDir) {
  console.error("Usage: node convert-tiles.mjs <directory>");
  process.exit(1);
}

async function findJpegs(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await findJpegs(path)));
    else if (entry.isFile() && /\.jpe?g$/.test(entry.name)) files.push(path);
  }
  return files;
}

const files = await findJpegs(targetDir);
for (const file of files) {
  const webpPath = file.replace(/\.jpe?g$/, ".webp");
  await sharp(file).webp({ quality: 85 }).toFile(webpPath);
  await unlink(file);
  console.log(`✓ ${file} → ${webpPath}`);
}
console.log(`Done: ${files.length} tiles converted.`);

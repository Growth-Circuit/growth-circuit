import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import sharp from "sharp";

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

let avatarBefore = 0;
let avatarAfter = 0;
const avatarFiles = [...walk("public/community/members"), ...walk("public/hosts")].filter((file) =>
  /\.(png|jpe?g)$/i.test(file),
);
for (const file of avatarFiles) {
  const orig = readFileSync(file);
  avatarBefore += orig.length;
  const ext = extname(file).toLowerCase();
  const pipe = sharp(orig).rotate().resize(160, 160, { fit: "cover", withoutEnlargement: true });
  const out =
    ext === ".png"
      ? await pipe.png({ palette: true, quality: 82, compressionLevel: 9, effort: 10 }).toBuffer()
      : await pipe.jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  if (out.length < orig.length) {
    writeFileSync(file, out);
    avatarAfter += out.length;
  } else {
    avatarAfter += orig.length;
  }
}

let blogBefore = 0;
let blogAfter = 0;
const blogFiles = walk("public/blog").filter((file) => /\.png$/i.test(file));
for (const file of blogFiles) {
  const orig = readFileSync(file);
  blogBefore += orig.length;
  const out = await sharp(orig).png({ palette: true, quality: 85, compressionLevel: 9, effort: 10 }).toBuffer();
  if (out.length < orig.length) {
    writeFileSync(file, out);
    blogAfter += out.length;
  } else {
    blogAfter += orig.length;
  }
}

console.log(`Avatars (${avatarFiles.length}): ${(avatarBefore / 1024).toFixed(1)} KB -> ${(avatarAfter / 1024).toFixed(1)} KB`);
console.log(`Blog PNGs (${blogFiles.length}): ${(blogBefore / 1024 / 1024).toFixed(2)} MB -> ${(blogAfter / 1024 / 1024).toFixed(2)} MB`);

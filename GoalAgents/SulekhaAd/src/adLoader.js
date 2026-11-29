import fs from 'node:fs';
import path from 'node:path';

export function loadAdData(adPath = path.resolve(process.cwd(), 'ad.json')) {
  if (!fs.existsSync(adPath)) {
    throw new Error(`Missing ad data file at: ${adPath}`);
  }

  const raw = fs.readFileSync(adPath, 'utf8');
  const ad = JSON.parse(raw);

  const required = ['category', 'title', 'description', 'city'];
  for (const field of required) {
    if (!ad[field] || typeof ad[field] !== 'string' || !ad[field].trim()) {
      throw new Error(`ad.json is missing required string field: "${field}"`);
    }
  }

  const images = Array.isArray(ad.images)
    ? ad.images.map((img) => path.resolve(path.dirname(adPath), img))
    : [];

  for (const imgPath of images) {
    if (!fs.existsSync(imgPath)) {
      throw new Error(`Image file not found: ${imgPath}`);
    }
  }

  return { ...ad, images };
}
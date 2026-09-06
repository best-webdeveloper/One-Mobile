import ZAI from 'z-ai-web-dev-sdk';
import fs from 'fs';

// 1344x704: both multiples of 32, pixels < 2^22, ratio 1.909 ≈ OG standard
const SIZE = '1344x704';

const PROMPT = `Luxury dark obsidian wide banner for a premium mobile phone store brand. Center-left: empty negative space for typography. Right third: elegant composition of floating premium smartphones and a smartphone silhouette with warm golden rim lighting, subtle champagne gold light rays descending from top, deep black obsidian background with rich warm amber glow pools, faint gold dust particles, high-end jewelry advertisement aesthetic, cinematic studio lighting, ultra premium, minimal, sophisticated, 8k quality. No text, no words, no letters.`;

async function main() {
  const zai = await ZAI.create();
  const response = await zai.images.generations.create({
    prompt: PROMPT,
    size: SIZE,
  });
  const base64 = response.data?.[0]?.base64;
  if (!base64) throw new Error('No image in response');
  const buffer = Buffer.from(base64, 'base64');
  fs.writeFileSync('/home/z/my-project/public/og-image.png', buffer);
  console.log(`OK: wrote /home/z/my-project/public/og-image.png (${(buffer.length / 1024).toFixed(0)} KB)`);
}

main().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });

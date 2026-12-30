// From a photo of any size to the small square one that is sent.
import { LIMITS, pictureUrl } from '../../shared/types.ts';

/** Side of the picture the server gets. The largest place it is shown at has 96 pixels. */
const SIDE = 320;

function canvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(width));
  c.height = Math.max(1, Math.round(height));
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  return [c, ctx];
}

/** The chosen picture on its way from the settings to the sheet, which cannot be handed a file through the history. */
let chosen: HTMLCanvasElement | null = null;
export const chosenPicture = () => chosen;

/** Reads a file. Fails when the browser does not know the format. */
export async function choosePicture(file: File): Promise<void> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    // A drawing without a size of its own (SVG) counts as one screen.
    const [w, h] = [img.naturalWidth || 1000, img.naturalHeight || 1000];
    const scale = Math.min(1, 1600 / Math.max(w, h));
    const [c, ctx] = canvas(w * scale, h * scale);
    // What is transparent would turn black in a JPEG.
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    chosen = c;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** The own picture for the file with everything Beröa knows, as a data address. */
export async function pictureAsText(id: string): Promise<string | null> {
  try {
    const res = await fetch(pictureUrl(id));
    if (!res.ok) return null;
    const reader = new FileReader();
    reader.readAsDataURL(await res.blob());
    await new Promise((r) => (reader.onloadend = r));
    return reader.result as string | null;
  } catch {
    return null;
  }
}

/** Cuts a square out of the picture. Drawing it anew leaves out where and when the photo was taken. */
export async function cutPicture(source: HTMLCanvasElement, x: number, y: number, side: number): Promise<Blob> {
  let [c, ctx] = canvas(side, side);
  ctx.drawImage(source, x, y, side, side, 0, 0, c.width, c.height);
  // Halving step by step keeps it sharp in browsers that otherwise skip pixels.
  while (c.width > SIDE) {
    const [half, on] = canvas(Math.max(SIDE, c.width / 2), Math.max(SIDE, c.height / 2));
    on.drawImage(c, 0, 0, half.width, half.height);
    c = half;
  }
  for (const quality of [0.86, 0.74, 0.6, 0.4]) {
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', quality));
    if (blob && blob.size <= LIMITS.pictureBytes) return blob;
  }
  throw new Error('Picture too large');
}

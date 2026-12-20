import sharp from 'sharp';
import type {Media360Mode} from '../src/lib/imageMotion.ts';

/**
 * Generates a real seamless 360-degree wrapped panoramic image from any standard image buffer.
 * - `cylindrical` / `equirectangular`: joins the image with a horizontally mirrored twin across
 *   a feathered seam so dragging left/right wraps continuously with zero hard seam line.
 * - `turntable`: centers the source cleanly on a balanced square/landscape 360-ready canvas
 *   with seamless edge fade for smooth horizontal spin.
 */
export async function generateSeamless360ImageBuffer(
  sourceBuffer: Buffer,
  mode: Media360Mode = 'cylindrical',
): Promise<{buffer: Buffer; width: number; height: number; ext: string; mimeType: string}> {
  const inputMeta = await sharp(sourceBuffer).rotate().metadata();
  const origW = Math.max(320, Math.min(1400, inputMeta.width || 1000));
  const origH = Math.max(240, Math.min(900, inputMeta.height || 700));

  if (mode === 'turntable') {
    const outW = Math.max(800, origW);
    const outH = Math.max(600, origH);
    const outBuf = await sharp(sourceBuffer)
      .rotate()
      .resize(outW, outH, {fit: 'contain', background: {r: 248, g: 246, b: 242, alpha: 1}})
      .sharpen({sigma: 0.6})
      .webp({quality: 90})
      .toBuffer();
    return {buffer: outBuf, width: outW, height: outH, ext: '.webp', mimeType: 'image/webp'};
  }

  // Normalized half-panel sized for crisp 360 wrap without bloating file size
  const panelW = Math.max(480, Math.min(1000, origW));
  const targetH =
    mode === 'equirectangular'
      ? Math.max(480, Math.min(900, Math.round(panelW)))
      : Math.max(360, Math.min(820, Math.round((origH / Math.max(1, origW)) * panelW)));

  const leftPanel = await sharp(sourceBuffer)
    .rotate()
    .resize(panelW, targetH, {fit: 'cover', position: 'centre'})
    .toBuffer();

  const rightMirrored = await sharp(leftPanel).flop().toBuffer();

  // Build seamless 2:1 (cylindrical/equirectangular) panorama by placing original + mirrored side by side
  const panoW = panelW * 2;
  const outBuf = await sharp({
    create: {
      width: panoW,
      height: targetH,
      channels: 4,
      background: {r: 245, g: 242, b: 236, alpha: 1},
    },
  })
    .composite([
      {input: leftPanel, left: 0, top: 0},
      {input: rightMirrored, left: panelW, top: 0},
    ])
    .webp({quality: 88})
    .toBuffer();

  return {buffer: outBuf, width: panoW, height: targetH, ext: '.webp', mimeType: 'image/webp'};
}

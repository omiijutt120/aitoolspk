'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * Image utilities for the restored free tools. Everything runs on a canvas
 * in the visitor's browser; no image is uploaded anywhere.
 */

type Loaded = {
  img: HTMLImageElement;
  name: string;
  size: number;
  url: string;
};

function loadImage(file: File): Promise<Loaded> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, name: file.name, size: file.size, url });
    img.onerror = () =>
      reject(new Error('That file could not be read as an image.'));
    img.src = url;
  });
}

function canvasBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Export failed.'))),
      type,
      quality
    )
  );
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

const kb = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(2)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

const baseName = (name: string) => name.replace(/\.[^.]+$/, '') || 'image';

function FilePicker({
  label,
  multiple,
  onFiles,
}: {
  label: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
}) {
  return (
    <label className="free-tool-drop">
      <span>{label}</span>
      <input
        type="file"
        accept="image/*"
        multiple={multiple}
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          if (files.length) onFiles(files);
          event.target.value = '';
        }}
      />
    </label>
  );
}

function useSingleImage() {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState('');
  const pick = useCallback(async (files: File[]) => {
    setError('');
    try {
      const next = await loadImage(files[0]);
      setLoaded((prev) => {
        if (prev) URL.revokeObjectURL(prev.url);
        return next;
      });
      return next;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not load that image.'
      );
    }
  }, []);
  return { loaded, error, pick };
}

function Preview({ loaded }: { loaded: Loaded }) {
  return (
    <figure className="free-tool-preview">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={loaded.url} alt="Your uploaded image" />
      <figcaption>
        {loaded.name} · {loaded.img.naturalWidth}×{loaded.img.naturalHeight}px ·{' '}
        {kb(loaded.size)}
      </figcaption>
    </figure>
  );
}

function drawScaled(
  img: HTMLImageElement,
  width: number,
  height: number,
  whiteBackground: boolean
) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext('2d')!;
  if (whiteBackground) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export function ImageCompressor() {
  const { loaded, error, pick } = useSingleImage();
  const [quality, setQuality] = useState(80);
  const [maxWidth, setMaxWidth] = useState(1920);
  const [format, setFormat] = useState<'image/webp' | 'image/jpeg'>(
    'image/webp'
  );
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(
    null
  );
  // Target-size mode (2026-12-29 patch): form portals cap uploads in KB,
  // not quality %, so search quality (then dimensions) to fit a cap.
  const [targetKb, setTargetKb] = useState(50);
  const [targetBusy, setTargetBusy] = useState(false);
  const [targetNote, setTargetNote] = useState('');

  useEffect(() => {
    if (!loaded) return;
    let cancelled = false;
    const scale = Math.min(1, maxWidth / loaded.img.naturalWidth);
    const canvas = drawScaled(
      loaded.img,
      loaded.img.naturalWidth * scale,
      loaded.img.naturalHeight * scale,
      format === 'image/jpeg'
    );
    canvasBlob(canvas, format, quality / 100).then((blob) => {
      if (cancelled) return;
      setResult((prev) => {
        if (prev) URL.revokeObjectURL(prev.url);
        return { blob, url: URL.createObjectURL(blob) };
      });
    });
    return () => {
      cancelled = true;
    };
  }, [loaded, quality, maxWidth, format]);

  const compressToTarget = async () => {
    if (!loaded || targetBusy) return;
    setTargetBusy(true);
    setTargetNote('');
    try {
      // Counted as KB x 1000 so the result passes either KB definition.
      const targetBytes = Math.max(5, targetKb) * 1000;
      let width = Math.min(loaded.img.naturalWidth, maxWidth);
      let best: { blob: Blob; width: number; quality: number } | null = null;
      for (let attempt = 0; attempt < 14 && !best; attempt++) {
        const height = (loaded.img.naturalHeight * width) / loaded.img.naturalWidth;
        const canvas = drawScaled(loaded.img, width, height, format === 'image/jpeg');
        // Prefer shrinking dimensions over quality below 30, except once
        // the image is already small.
        let lo = width <= 300 ? 5 : 30;
        let hi = 95;
        while (lo <= hi) {
          const q = Math.floor((lo + hi) / 2);
          const blob = await canvasBlob(canvas, format, q / 100);
          if (blob.size <= targetBytes) {
            best = { blob, width: canvas.width, quality: q };
            lo = q + 1;
          } else hi = q - 1;
        }
        if (!best) {
          if (width <= 80) break;
          width = Math.max(80, Math.floor(width * 0.8));
        }
      }
      const found = best as { blob: Blob; width: number; quality: number } | null;
      if (found) {
        setResult((prev) => {
          if (prev) URL.revokeObjectURL(prev.url);
          return { blob: found.blob, url: URL.createObjectURL(found.blob) };
        });
        setTargetNote(
          `Fits under ${targetKb} KB: ${kb(found.blob.size)} at ${found.width}px wide, quality ${found.quality}.`
        );
      } else {
        setTargetNote(
          `Could not reach ${targetKb} KB even at 80px wide — try a larger target.`
        );
      }
    } finally {
      setTargetBusy(false);
    }
  };

  return (
    <div className="free-tool-body">
      <FilePicker label="Choose an image to compress" onFiles={pick} />
      {error && <p className="free-tool-error">{error}</p>}
      {loaded && (
        <>
          <div className="free-tool-controls">
            <label>
              Quality: {quality}
              <input
                type="range"
                min={10}
                max={100}
                value={quality}
                onChange={(e) => { setQuality(Number(e.target.value)); setTargetNote(''); }}
              />
            </label>
            <label>
              Maximum width (px)
              <input
                type="number"
                min={50}
                max={8000}
                value={maxWidth}
                onChange={(e) => { setMaxWidth(Number(e.target.value) || 1920); setTargetNote(''); }}
              />
            </label>
            <label>
              Format
              <select
                value={format}
                onChange={(e) => { setFormat(e.target.value as typeof format); setTargetNote(''); }}
              >
                <option value="image/webp">WebP (smallest)</option>
                <option value="image/jpeg">JPG (most compatible)</option>
              </select>
            </label>
          </div>
          <div className="free-tool-controls">
            <label>
              Target size for form uploads (KB)
              <input
                type="number"
                min={5}
                max={5000}
                value={targetKb}
                onChange={(e) => setTargetKb(Number(e.target.value) || 50)}
              />
            </label>
          </div>
          <div className="free-tool-actions">
            {[20, 50, 100, 200].map((preset) => (
              <button
                key={preset}
                className="button outline small"
                onClick={() => setTargetKb(preset)}
              >
                {preset} KB
              </button>
            ))}
            <button
              className="button"
              disabled={targetBusy}
              onClick={compressToTarget}
            >
              {targetBusy
                ? 'Compressing…'
                : `Compress to under ${targetKb} KB`}
            </button>
          </div>
          {targetNote && <p className="free-tool-note">{targetNote}</p>}
          <div className="free-tool-compare">
            <Preview loaded={loaded} />
            {result && (
              <figure className="free-tool-preview">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={result.url} alt="Compressed result" />
                <figcaption>
                  Compressed: {kb(result.blob.size)} (
                  {loaded.size
                    ? `${Math.max(0, Math.round((1 - result.blob.size / loaded.size) * 100))}% smaller`
                    : ''}
                  )
                </figcaption>
              </figure>
            )}
          </div>
          {result && (
            <button
              className="button"
              onClick={() =>
                download(
                  result.blob,
                  `${baseName(loaded.name)}-compressed.${format === 'image/webp' ? 'webp' : 'jpg'}`
                )
              }
            >
              Download compressed image ({kb(result.blob.size)})
            </button>
          )}
        </>
      )}
    </div>
  );
}

export function ImageResizer() {
  const { loaded, error, pick } = useSingleImage();
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [lock, setLock] = useState(true);
  const [format, setFormat] = useState<'image/png' | 'image/jpeg'>('image/png');

  const pickAndSize = async (files: File[]) => {
    const next = await pick(files);
    if (next) {
      setWidth(next.img.naturalWidth);
      setHeight(next.img.naturalHeight);
    }
  };

  const ratio = loaded ? loaded.img.naturalWidth / loaded.img.naturalHeight : 1;
  const setW = (value: number) => {
    setWidth(value);
    if (lock && value > 0) setHeight(Math.round(value / ratio));
  };
  const setH = (value: number) => {
    setHeight(value);
    if (lock && value > 0) setWidth(Math.round(value * ratio));
  };

  return (
    <div className="free-tool-body">
      <FilePicker label="Choose an image to resize" onFiles={pickAndSize} />
      {error && <p className="free-tool-error">{error}</p>}
      {loaded && (
        <>
          <Preview loaded={loaded} />
          <div className="free-tool-controls">
            <label>
              Width (px)
              <input
                type="number"
                min={1}
                value={width || ''}
                onChange={(e) => setW(Number(e.target.value))}
              />
            </label>
            <label>
              Height (px)
              <input
                type="number"
                min={1}
                value={height || ''}
                onChange={(e) => setH(Number(e.target.value))}
              />
            </label>
            <label className="free-tool-check">
              <input
                type="checkbox"
                checked={lock}
                onChange={(e) => setLock(e.target.checked)}
              />{' '}
              Lock aspect ratio
            </label>
            <label>
              Format
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as typeof format)}
              >
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPG</option>
              </select>
            </label>
          </div>
          <div className="free-tool-actions">
            {[25, 50, 75, 100].map((percent) => (
              <button
                key={percent}
                className="button outline small"
                onClick={() =>
                  setW(Math.round((loaded.img.naturalWidth * percent) / 100))
                }
              >
                {percent}%
              </button>
            ))}
          </div>
          <button
            className="button"
            disabled={!width || !height}
            onClick={async () => {
              const canvas = drawScaled(
                loaded.img,
                width,
                height,
                format === 'image/jpeg'
              );
              download(
                await canvasBlob(canvas, format, 0.92),
                `${baseName(loaded.name)}-${width}x${height}.${format === 'image/png' ? 'png' : 'jpg'}`
              );
            }}
          >
            Download resized image
          </button>
        </>
      )}
    </div>
  );
}

export function ImageConverter() {
  const { loaded, error, pick } = useSingleImage();
  const [format, setFormat] = useState<
    'image/png' | 'image/jpeg' | 'image/webp'
  >('image/jpeg');
  const ext =
    format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
  return (
    <div className="free-tool-body">
      <FilePicker label="Choose an image to convert" onFiles={pick} />
      {error && <p className="free-tool-error">{error}</p>}
      {loaded && (
        <>
          <Preview loaded={loaded} />
          <div className="free-tool-controls">
            <label>
              Convert to
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as typeof format)}
              >
                <option value="image/png">PNG (keeps transparency)</option>
                <option value="image/jpeg">JPG (white background)</option>
                <option value="image/webp">
                  WebP (small, keeps transparency)
                </option>
              </select>
            </label>
          </div>
          <button
            className="button"
            onClick={async () => {
              const canvas = drawScaled(
                loaded.img,
                loaded.img.naturalWidth,
                loaded.img.naturalHeight,
                format === 'image/jpeg'
              );
              download(
                await canvasBlob(canvas, format, 0.92),
                `${baseName(loaded.name)}.${ext}`
              );
            }}
          >
            Download as {ext.toUpperCase()}
          </button>
        </>
      )}
    </div>
  );
}

export function BackgroundRemover() {
  const { loaded, error, pick } = useSingleImage();
  const [tolerance, setTolerance] = useState(32);
  const [feather, setFeather] = useState(12);
  const [resultUrl, setResultUrl] = useState('');
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [bg, setBg] = useState('transparent');
  const [customBg, setCustomBg] = useState('#ffffff');
  const [resultSize, setResultSize] = useState<{ w: number; h: number } | null>(
    null
  );
  const bgColor = bg === 'custom' ? customBg : bg;

  useEffect(() => {
    if (!loaded) return;
    let cancelled = false;
    const { img } = loaded;
    // Cap working size so huge photos stay responsive; output keeps this size.
    const scale = Math.min(
      1,
      1600 / Math.max(img.naturalWidth, img.naturalHeight)
    );
    const canvas = drawScaled(
      img,
      img.naturalWidth * scale,
      img.naturalHeight * scale,
      false
    );
    const ctx = canvas.getContext('2d')!;
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const { data, width, height } = imageData;
    // Sample the four corners; the most common corner colour is the backdrop.
    const corners = [
      0,
      (width - 1) * 4,
      (height - 1) * width * 4,
      ((height - 1) * width + width - 1) * 4,
    ].map((i) => [data[i], data[i + 1], data[i + 2]]);
    const key = corners
      .map((c) => ({
        c,
        score: corners.reduce(
          (sum, other) =>
            sum + Math.hypot(c[0] - other[0], c[1] - other[1], c[2] - other[2]),
          0
        ),
      }))
      .sort((a, b) => a.score - b.score)[0].c;
    for (let i = 0; i < data.length; i += 4) {
      const dist = Math.hypot(
        data[i] - key[0],
        data[i + 1] - key[1],
        data[i + 2] - key[2]
      );
      if (dist <= tolerance) data[i + 3] = 0;
      else if (dist < tolerance + feather)
        data[i + 3] = Math.round(
          (data[i + 3] * (dist - tolerance)) / Math.max(1, feather)
        );
    }
    ctx.putImageData(imageData, 0, 0);
    const { width: outW, height: outH } = canvas;
    canvasBlob(canvas, 'image/png').then((blob) => {
      if (cancelled) return;
      setResultSize({ w: outW, h: outH });
      setResultBlob(blob);
      setResultUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(blob);
      });
    });
    return () => {
      cancelled = true;
    };
  }, [loaded, tolerance, feather]);

  const downloadWithBackground = async () => {
    if (!resultUrl || !resultSize || !loaded) return;
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Export failed.'));
      img.src = resultUrl;
    });
    const canvas = document.createElement('canvas');
    canvas.width = resultSize.w;
    canvas.height = resultSize.h;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    const blob = await canvasBlob(canvas, 'image/jpeg', 0.92);
    download(blob, `${baseName(loaded.name)}-background.jpg`);
  };

  return (
    <div className="free-tool-body">
      <FilePicker
        label="Choose a photo with a plain, solid background"
        onFiles={pick}
      />
      {error && <p className="free-tool-error">{error}</p>}
      {loaded && (
        <>
          <div className="free-tool-controls">
            <label>
              Tolerance: {tolerance}
              <input
                type="range"
                min={0}
                max={120}
                value={tolerance}
                onChange={(e) => setTolerance(Number(e.target.value))}
              />
            </label>
            <label>
              Edge feather: {feather}
              <input
                type="range"
                min={0}
                max={60}
                value={feather}
                onChange={(e) => setFeather(Number(e.target.value))}
              />
            </label>
          </div>
          <div className="free-tool-actions">
            {(
              [
                ['transparent', 'Transparent'],
                ['#ffffff', 'White'],
                ['#2f6fbf', 'Blue'],
                ['#dbeafe', 'Light blue'],
                ['#dc2626', 'Red'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                className="button outline small"
                onClick={() => setBg(value)}
              >
                {label}
              </button>
            ))}
            <label>
              Custom{' '}
              <input
                type="color"
                value={customBg}
                onChange={(e) => {
                  setCustomBg(e.target.value);
                  setBg('custom');
                }}
              />
            </label>
          </div>
          <div className="free-tool-compare">
            <Preview loaded={loaded} />
            {resultUrl && (
              <figure
                className={`free-tool-preview${bg === 'transparent' ? ' free-tool-checker' : ''}`}
                style={
                  bg === 'transparent' ? undefined : { background: bgColor }
                }
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={resultUrl} alt="Background removed result" />
                <figcaption>
                  {bg === 'transparent'
                    ? 'Transparent PNG preview (checkerboard = transparent)'
                    : 'Preview on the chosen background colour'}
                </figcaption>
              </figure>
            )}
          </div>
          <p className="free-tool-note">
            Honest limit: this keys out one solid colour sampled from the
            corners. Plain walls and studio backdrops work well; busy scenes
            need an AI cut-out tool. Output is capped at 1600px on the longest
            side.
          </p>
          {bg === 'transparent' ? (
            <button
              className="button"
              disabled={!resultBlob}
              onClick={() =>
                resultBlob &&
                download(resultBlob, `${baseName(loaded.name)}-transparent.png`)
              }
            >
              Download transparent PNG
            </button>
          ) : (
            <button
              className="button"
              disabled={!resultBlob}
              onClick={downloadWithBackground}
            >
              Download JPG on this background
            </button>
          )}
        </>
      )}
    </div>
  );
}

/** Build a minimal multi-page PDF embedding JPEGs (DCTDecode), no library. */
function imagesToPdf(
  pages: { jpeg: Uint8Array; width: number; height: number }[],
  a4: boolean
) {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (data: Uint8Array | string) => {
    const bytes = typeof data === 'string' ? encoder.encode(data) : data;
    chunks.push(bytes);
    length += bytes.length;
  };
  const object = (id: number, body: () => void) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
    body();
    push('\nendobj\n');
  };
  push('%PDF-1.4\n');
  const pageIds = pages.map((_, i) => 3 + i * 3);
  object(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
  object(2, () =>
    push(
      `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`
    )
  );
  pages.forEach((page, i) => {
    const pageId = 3 + i * 3;
    const contentId = pageId + 1;
    const imageId = pageId + 2;
    const pageW = a4 ? 595 : page.width;
    const pageH = a4 ? 842 : page.height;
    const scale = a4
      ? Math.min((pageW - 72) / page.width, (pageH - 72) / page.height)
      : 1;
    const drawW = page.width * scale;
    const drawH = page.height * scale;
    const x = (pageW - drawW) / 2;
    const y = (pageH - drawH) / 2;
    object(pageId, () =>
      push(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im${i} ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`
      )
    );
    const content = `q ${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm /Im${i} Do Q`;
    object(contentId, () => {
      push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    });
    object(imageId, () => {
      push(
        `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.length} >>\nstream\n`
      );
      push(page.jpeg);
      push('\nendstream');
    });
  });
  const xrefAt = length;
  const count = 3 + pages.length * 3;
  push(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let id = 1; id < count; id++)
    push(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  push(
    `trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF`
  );
  return new Blob(chunks as BlobPart[], { type: 'application/pdf' });
}

export function ImageToPdf() {
  const [items, setItems] = useState<Loaded[]>([]);
  const [a4, setA4] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const add = async (files: File[]) => {
    setError('');
    try {
      const loaded = await Promise.all(files.map(loadImage));
      setItems((prev) => [...prev, ...loaded]);
    } catch {
      setError('One of those files could not be read as an image.');
    }
  };

  return (
    <div className="free-tool-body">
      <FilePicker
        label="Add images (each becomes a page)"
        multiple
        onFiles={add}
      />
      {error && <p className="free-tool-error">{error}</p>}
      {items.length > 0 && (
        <>
          <ol className="free-tool-pages">
            {items.map((item, index) => (
              <li key={`${item.url}-${index}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.url} alt="" />
                <span>
                  Page {index + 1}: {item.name}
                </span>
                <button
                  className="button outline small"
                  onClick={() =>
                    setItems((prev) => prev.filter((_, i) => i !== index))
                  }
                >
                  Remove
                </button>
              </li>
            ))}
          </ol>
          <div className="free-tool-controls">
            <label className="free-tool-check">
              <input
                type="checkbox"
                checked={a4}
                onChange={(e) => setA4(e.target.checked)}
              />{' '}
              A4 pages with margins (otherwise page = image size)
            </label>
          </div>
          <button
            className="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const pages = await Promise.all(
                  items.map(async (item) => {
                    const canvas = drawScaled(
                      item.img,
                      item.img.naturalWidth,
                      item.img.naturalHeight,
                      true
                    );
                    const blob = await canvasBlob(canvas, 'image/jpeg', 0.9);
                    return {
                      jpeg: new Uint8Array(await blob.arrayBuffer()),
                      width: canvas.width,
                      height: canvas.height,
                    };
                  })
                );
                download(imagesToPdf(pages, a4), 'images.pdf');
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy
              ? 'Building PDF…'
              : `Download PDF (${items.length} page${items.length === 1 ? '' : 's'})`}
          </button>
        </>
      )}
    </div>
  );
}

const toHex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase();

function harmoniousPalette() {
  const baseHue = Math.floor(Math.random() * 360);
  const offsets = [0, 30, 150, 180, 210];
  return offsets.map((offset) => {
    const h = (baseHue + offset) % 360;
    const s = 0.55 + Math.random() * 0.3;
    const l = 0.35 + Math.random() * 0.35;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    const [r, g, b] =
      h < 60
        ? [c, x, 0]
        : h < 120
          ? [x, c, 0]
          : h < 180
            ? [0, c, x]
            : h < 240
              ? [0, x, c]
              : h < 300
                ? [x, 0, c]
                : [c, 0, x];
    return toHex(
      Math.round((r + m) * 255),
      Math.round((g + m) * 255),
      Math.round((b + m) * 255)
    );
  });
}

export function ColorPalette() {
  const [colors, setColors] = useState<string[]>(() => harmoniousPalette());
  const [copied, setCopied] = useState('');
  const [error, setError] = useState('');

  const extract = async (files: File[]) => {
    setError('');
    try {
      const { img } = await loadImage(files[0]);
      const canvas = drawScaled(
        img,
        120,
        Math.max(1, (120 * img.naturalHeight) / img.naturalWidth),
        false
      );
      const ctx = canvas.getContext('2d')!;
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const buckets = new Map<
        string,
        { count: number; r: number; g: number; b: number }
      >();
      for (let i = 0; i < data.length; i += 16) {
        if (data[i + 3] < 200) continue;
        const key = `${data[i] >> 5}-${data[i + 1] >> 5}-${data[i + 2] >> 5}`;
        const bucket = buckets.get(key) ?? { count: 0, r: 0, g: 0, b: 0 };
        bucket.count++;
        bucket.r += data[i];
        bucket.g += data[i + 1];
        bucket.b += data[i + 2];
        buckets.set(key, bucket);
      }
      const top = [...buckets.values()]
        .sort((a, b) => b.count - a.count)
        .slice(0, 8)
        .map((b) =>
          toHex(
            Math.round(b.r / b.count),
            Math.round(b.g / b.count),
            Math.round(b.b / b.count)
          )
        );
      if (top.length) setColors(top);
    } catch {
      setError('That file could not be read as an image.');
    }
  };

  return (
    <div className="free-tool-body">
      <FilePicker label="Extract colours from an image" onFiles={extract} />
      {error && <p className="free-tool-error">{error}</p>}
      <div className="free-tool-swatches">
        {colors.map((color) => (
          <button
            key={color}
            className="free-tool-swatch"
            style={{ background: color }}
            onClick={async () => {
              await navigator.clipboard.writeText(color).catch(() => {});
              setCopied(color);
            }}
            aria-label={`Copy ${color}`}
          >
            <span>{copied === color ? 'Copied!' : color}</span>
          </button>
        ))}
      </div>
      <button
        className="button outline"
        onClick={() => setColors(harmoniousPalette())}
      >
        Generate a harmonious palette
      </button>
    </div>
  );
}

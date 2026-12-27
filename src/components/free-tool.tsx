'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { qrMatrix } from '@/lib/qr-encode.mjs';
import {
  BackgroundRemover,
  ColorPalette,
  ImageCompressor,
  ImageConverter,
  ImageResizer,
  ImageToPdf,
} from './free-tool-image';

/**
 * Client-side implementations for the restored free tools. Every tool runs
 * entirely in the browser; nothing typed or uploaded here leaves the device.
 */

function CopyButton({
  text,
  label = 'Copy',
}: {
  text: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="button outline small"
      disabled={!text}
      onClick={async () => {
        await navigator.clipboard.writeText(text).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }}
    >
      {copied ? 'Copied!' : label}
    </button>
  );
}

function downloadText(text: string, filename: string, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function WordCounter() {
  const [text, setText] = useState('');
  const stats = useMemo(() => {
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const sentences = (text.match(/[^.!?]+[.!?]+/g) ?? []).length;
    const paragraphs = text.trim()
      ? text
          .trim()
          .split(/\n\s*\n/)
          .filter(Boolean).length
      : 0;
    const counts = new Map<string, number>();
    for (const word of text.toLowerCase().match(/[a-z0-9']+/g) ?? [])
      if (word.length > 3) counts.set(word, (counts.get(word) ?? 0) + 1);
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
    return {
      words,
      chars: text.length,
      charsNoSpaces: text.replace(/\s/g, '').length,
      sentences,
      paragraphs,
      reading: words / 200,
      speaking: words / 130,
      top,
    };
  }, [text]);
  const minutes = (value: number) =>
    value < 1
      ? `${Math.max(1, Math.round(value * 60))} sec`
      : `${value.toFixed(1)} min`;
  return (
    <div className="free-tool-body">
      <textarea
        className="free-tool-textarea"
        rows={10}
        placeholder="Paste or type your text here…"
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-label="Text to count"
      />
      <dl className="free-tool-stats">
        <div>
          <dt>Words</dt>
          <dd>{stats.words.toLocaleString()}</dd>
        </div>
        <div>
          <dt>Characters</dt>
          <dd>{stats.chars.toLocaleString()}</dd>
        </div>
        <div>
          <dt>Without spaces</dt>
          <dd>{stats.charsNoSpaces.toLocaleString()}</dd>
        </div>
        <div>
          <dt>Sentences</dt>
          <dd>{stats.sentences}</dd>
        </div>
        <div>
          <dt>Paragraphs</dt>
          <dd>{stats.paragraphs}</dd>
        </div>
        <div>
          <dt>Reading time</dt>
          <dd>{stats.words ? minutes(stats.reading) : '—'}</dd>
        </div>
        <div>
          <dt>Speaking time</dt>
          <dd>{stats.words ? minutes(stats.speaking) : '—'}</dd>
        </div>
      </dl>
      {stats.top.length > 0 && (
        <p className="free-tool-note">
          Most used words:{' '}
          {stats.top
            .map(
              ([word, count]) =>
                `${word} (${count}, ${((count / Math.max(1, stats.words)) * 100).toFixed(1)}%)`
            )
            .join(' · ')}
        </p>
      )}
    </div>
  );
}

const CASES: { label: string; apply: (text: string) => string }[] = [
  { label: 'UPPERCASE', apply: (t) => t.toUpperCase() },
  { label: 'lowercase', apply: (t) => t.toLowerCase() },
  {
    label: 'Title Case',
    apply: (t) => t.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()),
  },
  {
    label: 'Sentence case',
    apply: (t) =>
      t.toLowerCase().replace(/(^\s*\w|[.!?]\s*\w)/g, (c) => c.toUpperCase()),
  },
  {
    label: 'camelCase',
    apply: (t) =>
      t
        .toLowerCase()
        .replace(/[^a-z0-9]+(.)/g, (_, c: string) => c.toUpperCase())
        .replace(/^./, (c) => c.toLowerCase()),
  },
  {
    label: 'PascalCase',
    apply: (t) =>
      t
        .toLowerCase()
        .replace(/[^a-z0-9]+(.)/g, (_, c: string) => c.toUpperCase())
        .replace(/^./, (c) => c.toUpperCase()),
  },
  {
    label: 'snake_case',
    apply: (t) =>
      t
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_'),
  },
  {
    label: 'kebab-case',
    apply: (t) =>
      t
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-'),
  },
  {
    label: 'aLtErNaTiNg',
    apply: (t) =>
      [...t]
        .map((c, i) => (i % 2 ? c.toUpperCase() : c.toLowerCase()))
        .join(''),
  },
  {
    label: 'iNVERSE',
    apply: (t) =>
      [...t]
        .map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()))
        .join(''),
  },
];

function TextCaseConverter() {
  const [text, setText] = useState('');
  const [output, setOutput] = useState('');
  return (
    <div className="free-tool-body">
      <textarea
        className="free-tool-textarea"
        rows={6}
        placeholder="Paste text to convert…"
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-label="Text to convert"
      />
      <div className="free-tool-actions">
        {CASES.map((item) => (
          <button
            key={item.label}
            className="button outline small"
            onClick={() => setOutput(item.apply(text))}
          >
            {item.label}
          </button>
        ))}
      </div>
      <textarea
        className="free-tool-textarea"
        rows={6}
        readOnly
        value={output}
        placeholder="Converted text appears here"
        aria-label="Converted text"
      />
      <CopyButton text={output} label="Copy result" />
    </div>
  );
}

function WhatsappLinkGenerator() {
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState(
    'Assalamualaikum! Mujhe is plan ki price aur details chahiye.'
  );
  const normalized = useMemo(() => {
    let digits = phone.replace(/\D/g, '');
    if (digits.startsWith('0092')) digits = digits.slice(2);
    if (digits.startsWith('0')) digits = `92${digits.slice(1)}`;
    return digits;
  }, [phone]);
  const valid = normalized.length >= 10 && normalized.length <= 15;
  const link = valid
    ? `https://wa.me/${normalized}${message.trim() ? `?text=${encodeURIComponent(message.trim())}` : ''}`
    : '';
  return (
    <div className="free-tool-body">
      <div className="free-tool-controls">
        <label>
          WhatsApp number
          <input
            type="tel"
            placeholder="03xx xxxxxxx or +92 3xx xxxxxxx"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </label>
      </div>
      <label className="free-tool-field">
        Pre-filled message
        <textarea
          className="free-tool-textarea"
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </label>
      {phone && !valid && (
        <p className="free-tool-error">
          That number looks incomplete — enter a full mobile number.
        </p>
      )}
      {link && (
        <>
          <p className="free-tool-result">
            <a href={link} target="_blank" rel="noopener noreferrer">
              {link}
            </a>
          </p>
          <div className="free-tool-actions">
            <CopyButton text={link} label="Copy link" />
            <a
              className="button outline small"
              href={link}
              target="_blank"
              rel="noopener noreferrer"
            >
              Test on WhatsApp
            </a>
            <Link
              className="button outline small"
              href="/tools/qr-code-generator/"
            >
              Make a QR code for it
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

function makePassword(
  length: number,
  sets: { lower: boolean; upper: boolean; digits: boolean; symbols: boolean }
) {
  const pools = [
    sets.lower && 'abcdefghijkmnpqrstuvwxyz',
    sets.upper && 'ABCDEFGHJKLMNPQRSTUVWXYZ',
    sets.digits && '23456789',
    sets.symbols && '!@#$%^&*()-_=+[]{}<>?',
  ].filter(Boolean) as string[];
  if (!pools.length) return '';
  const all = pools.join('');
  const random = (max: number) => {
    const array = new Uint32Array(1);
    const limit = Math.floor(0xffffffff / max) * max;
    do {
      crypto.getRandomValues(array);
    } while (array[0] >= limit);
    return array[0] % max;
  };
  const chars = pools.map((pool) => pool[random(pool.length)]);
  while (chars.length < length) chars.push(all[random(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.slice(0, length).join('');
}

function PasswordGenerator() {
  const [length, setLength] = useState(16);
  const [sets, setSets] = useState({
    lower: true,
    upper: true,
    digits: true,
    symbols: true,
  });
  const [password, setPassword] = useState(() =>
    makePassword(16, { lower: true, upper: true, digits: true, symbols: true })
  );
  const generate = () => setPassword(makePassword(length, sets));
  const strength =
    length >= 20
      ? 'Very strong'
      : length >= 16
        ? 'Strong'
        : length >= 12
          ? 'Good'
          : 'Weak — use 16+';
  return (
    <div className="free-tool-body">
      <p className="free-tool-result free-tool-password">{password || '…'}</p>
      <div className="free-tool-controls">
        <label>
          Length: {length}
          <input
            type="range"
            min={8}
            max={64}
            value={length}
            onChange={(e) => setLength(Number(e.target.value))}
          />
        </label>
        {(
          [
            ['lower', 'a–z'],
            ['upper', 'A–Z'],
            ['digits', '0–9'],
            ['symbols', 'Symbols'],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="free-tool-check">
            <input
              type="checkbox"
              checked={sets[key]}
              onChange={(e) => setSets({ ...sets, [key]: e.target.checked })}
            />{' '}
            {label}
          </label>
        ))}
      </div>
      <p className="free-tool-note">
        Strength by length: {strength}. Generated locally with
        crypto.getRandomValues.
      </p>
      <div className="free-tool-actions">
        <button className="button" onClick={generate}>
          Generate new
        </button>
        <CopyButton text={password} label="Copy password" />
      </div>
    </div>
  );
}

function QrCodeGenerator() {
  const [text, setText] = useState('https://aitoolspk.tech/');
  const [size, setSize] = useState(512);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const qr = useMemo(
    () => (text.trim() ? qrMatrix(text.trim()) : null),
    [text]
  );
  const tooLong = text.trim().length > 0 && !qr;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !qr) return;
    const quiet = 4;
    const scale = Math.max(1, Math.floor(size / (qr.size + quiet * 2)));
    canvas.width = (qr.size + quiet * 2) * scale;
    canvas.height = canvas.width;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#000000';
    qr.modules.forEach((row, y) =>
      row.forEach((dark, x) => {
        if (dark)
          ctx.fillRect((x + quiet) * scale, (y + quiet) * scale, scale, scale);
      })
    );
  }, [qr, size]);

  return (
    <div className="free-tool-body">
      <label className="free-tool-field">
        Link or text
        <textarea
          className="free-tool-textarea"
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="https://… or any text"
        />
      </label>
      {tooLong && (
        <p className="free-tool-error">
          Too long for a single QR code (max about 213 bytes). Shorten the link
          or text.
        </p>
      )}
      {qr && (
        <>
          <canvas
            ref={canvasRef}
            className="free-tool-qr"
            aria-label="Generated QR code"
          />
          <div className="free-tool-controls">
            <label>
              Download size
              <select
                value={size}
                onChange={(e) => setSize(Number(e.target.value))}
              >
                <option value={256}>256px</option>
                <option value={512}>512px</option>
                <option value={1024}>1024px</option>
              </select>
            </label>
          </div>
          <button
            className="button"
            onClick={() =>
              canvasRef.current?.toBlob((blob) => {
                if (!blob) return;
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'qr-code.png';
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 4000);
              })
            }
          >
            Download QR PNG
          </button>
        </>
      )}
    </div>
  );
}

function BmiCalculator() {
  const [unit, setUnit] = useState<'metric' | 'imperial'>('metric');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const result = useMemo(() => {
    const h = parseFloat(height);
    const w = parseFloat(weight);
    if (!h || !w || h <= 0 || w <= 0) return null;
    const heightM = unit === 'metric' ? h / 100 : h * 0.0254;
    const weightKg = unit === 'metric' ? w : w * 0.453592;
    const bmi = weightKg / (heightM * heightM);
    const category =
      bmi < 18.5
        ? 'Underweight'
        : bmi < 25
          ? 'Healthy'
          : bmi < 30
            ? 'Overweight'
            : 'Obese';
    const lowKg = 18.5 * heightM * heightM;
    const highKg = 24.9 * heightM * heightM;
    const convert = (kg: number) =>
      unit === 'metric'
        ? `${kg.toFixed(1)} kg`
        : `${(kg / 0.453592).toFixed(1)} lb`;
    return { bmi, category, range: `${convert(lowKg)} – ${convert(highKg)}` };
  }, [unit, height, weight]);
  return (
    <div className="free-tool-body">
      <div className="free-tool-controls">
        <label>
          Units
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value as typeof unit)}
          >
            <option value="metric">Metric (cm / kg)</option>
            <option value="imperial">Imperial (inches / lb)</option>
          </select>
        </label>
        <label>
          Height ({unit === 'metric' ? 'cm' : 'total inches'})
          <input
            type="number"
            min={0}
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            placeholder={unit === 'metric' ? '170' : '67'}
          />
        </label>
        <label>
          Weight ({unit === 'metric' ? 'kg' : 'lb'})
          <input
            type="number"
            min={0}
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            placeholder={unit === 'metric' ? '70' : '154'}
          />
        </label>
      </div>
      {result && (
        <dl className="free-tool-stats">
          <div>
            <dt>Your BMI</dt>
            <dd>{result.bmi.toFixed(1)}</dd>
          </div>
          <div>
            <dt>Category</dt>
            <dd>{result.category}</dd>
          </div>
          <div>
            <dt>Healthy range for your height</dt>
            <dd>{result.range}</dd>
          </div>
        </dl>
      )}
      <p className="free-tool-note">
        BMI is a rough adult screening number. It does not account for muscle
        mass, age or body composition — not medical advice.
      </p>
    </div>
  );
}

function JsonFormatter() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const run = (mode: 'format' | 'minify' | 'validate') => {
    setError('');
    try {
      const parsed = JSON.parse(input);
      if (mode === 'validate') {
        setOutput('Valid JSON ✓');
        return;
      }
      setOutput(
        mode === 'format'
          ? JSON.stringify(parsed, null, 2)
          : JSON.stringify(parsed)
      );
    } catch (err) {
      setOutput('');
      setError(
        err instanceof Error ? `Invalid JSON: ${err.message}` : 'Invalid JSON.'
      );
    }
  };
  return (
    <div className="free-tool-body">
      <textarea
        className="free-tool-textarea free-tool-mono"
        rows={10}
        placeholder='{"paste":"your JSON here"}'
        value={input}
        onChange={(e) => setInput(e.target.value)}
        aria-label="JSON input"
      />
      <div className="free-tool-actions">
        <button className="button" onClick={() => run('format')}>
          Format
        </button>
        <button className="button outline" onClick={() => run('minify')}>
          Minify
        </button>
        <button className="button outline" onClick={() => run('validate')}>
          Validate
        </button>
      </div>
      {error && <p className="free-tool-error">{error}</p>}
      {output && (
        <>
          <textarea
            className="free-tool-textarea free-tool-mono"
            rows={10}
            readOnly
            value={output}
            aria-label="JSON output"
          />
          <div className="free-tool-actions">
            <CopyButton text={output} label="Copy result" />
            <button
              className="button outline small"
              onClick={() =>
                downloadText(output, 'formatted.json', 'application/json')
              }
            >
              Download .json
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function Base64Tool() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const encode = () => {
    setError('');
    const bytes = new TextEncoder().encode(input);
    let binary = '';
    bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
    setOutput(btoa(binary));
  };
  const decode = () => {
    setError('');
    try {
      const binary = atob(input.trim().replace(/\s/g, ''));
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      setOutput(new TextDecoder().decode(bytes));
    } catch {
      setOutput('');
      setError('That is not valid Base64.');
    }
  };
  return (
    <div className="free-tool-body">
      <textarea
        className="free-tool-textarea free-tool-mono"
        rows={6}
        placeholder="Text to encode, or Base64 to decode (Urdu and emoji supported)"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        aria-label="Base64 input"
      />
      <div className="free-tool-actions">
        <button className="button" onClick={encode}>
          Encode to Base64
        </button>
        <button className="button outline" onClick={decode}>
          Decode from Base64
        </button>
        <label className="button outline small free-tool-file-button">
          Encode a file
          <input
            type="file"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const bytes = new Uint8Array(await file.arrayBuffer());
              let binary = '';
              const chunk = 0x8000;
              for (let i = 0; i < bytes.length; i += chunk)
                binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
              setError('');
              setOutput(btoa(binary));
            }}
          />
        </label>
      </div>
      {error && <p className="free-tool-error">{error}</p>}
      {output && (
        <>
          <textarea
            className="free-tool-textarea free-tool-mono"
            rows={6}
            readOnly
            value={output}
            aria-label="Base64 output"
          />
          <CopyButton text={output} label="Copy result" />
        </>
      )}
    </div>
  );
}

function escapeHtml(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function inlineMarkdown(text: string) {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/!\[([^\]]*)\]\((https?:[^)\s]+)\)/g, '<img src="$2" alt="$1">')
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
}

export function markdownToHtml(markdown: string) {
  const lines = markdown.split('\n');
  const html: string[] = [];
  let list: 'ul' | 'ol' | null = null;
  let inCode = false;
  let code: string[] = [];
  let paragraph: string[] = [];
  const flushParagraph = () => {
    if (paragraph.length) {
      html.push(`<p>${inlineMarkdown(paragraph.join(' '))}</p>`);
      paragraph = [];
    }
  };
  const closeList = () => {
    if (list) {
      html.push(`</${list}>`);
      list = null;
    }
  };
  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      if (inCode) {
        html.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`);
        code = [];
        inCode = false;
      } else {
        flushParagraph();
        closeList();
        inCode = true;
      }
      continue;
    }
    if (inCode) {
      code.push(line);
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    const bullet = line.match(/^\s*[-*+]\s+(.*)$/);
    const numbered = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (heading) {
      flushParagraph();
      closeList();
      html.push(
        `<h${heading[1].length}>${inlineMarkdown(heading[2])}</h${heading[1].length}>`
      );
    } else if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      flushParagraph();
      closeList();
      html.push('<hr>');
    } else if (line.startsWith('> ')) {
      flushParagraph();
      closeList();
      html.push(
        `<blockquote><p>${inlineMarkdown(line.slice(2))}</p></blockquote>`
      );
    } else if (bullet || numbered) {
      flushParagraph();
      const kind = bullet ? 'ul' : 'ol';
      if (list !== kind) {
        closeList();
        html.push(`<${kind}>`);
        list = kind;
      }
      html.push(`<li>${inlineMarkdown((bullet ?? numbered)![1])}</li>`);
    } else if (!line.trim()) {
      flushParagraph();
      closeList();
    } else {
      paragraph.push(line.trim());
    }
  }
  if (inCode)
    html.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`);
  flushParagraph();
  closeList();
  return html.join('\n');
}

function MarkdownToHtml() {
  const [input, setInput] = useState(
    '## Heading\n\nWrite **Markdown** here and get *HTML*.\n\n- One\n- Two\n\n[Ai Tools PK](https://aitoolspk.tech/)'
  );
  const html = useMemo(() => markdownToHtml(input), [input]);
  return (
    <div className="free-tool-body">
      <div className="free-tool-split">
        <label className="free-tool-field">
          Markdown
          <textarea
            className="free-tool-textarea free-tool-mono"
            rows={12}
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </label>
        <div className="free-tool-field">
          <span>Preview</span>
          <div
            className="free-tool-preview-box"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </div>
      </div>
      <textarea
        className="free-tool-textarea free-tool-mono"
        rows={8}
        readOnly
        value={html}
        aria-label="Generated HTML"
      />
      <CopyButton text={html} label="Copy HTML" />
    </div>
  );
}

function SeoAnalyzer() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [keyword, setKeyword] = useState('');
  const [body, setBody] = useState('');
  const checks = useMemo(() => {
    const text = body.replace(/<[^>]+>/g, ' ');
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const h1 = (body.match(/<h1[\s>]/gi) ?? []).length;
    const headings = (body.match(/<h[2-6][\s>]/gi) ?? []).length;
    const keywordUses = keyword.trim()
      ? (
          text.toLowerCase().match(
            new RegExp(
              keyword
                .trim()
                .toLowerCase()
                .replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
              'g'
            )
          ) ?? []
        ).length
      : 0;
    const density = words && keywordUses ? (keywordUses / words) * 100 : 0;
    return [
      {
        label: 'Title length',
        value: `${title.length} characters`,
        ok: title.length >= 30 && title.length <= 60,
        hint: 'Aim for 30–60 characters so it displays in full.',
      },
      {
        label: 'Meta description length',
        value: `${description.length} characters`,
        ok: description.length >= 120 && description.length <= 160,
        hint: 'Aim for 120–160 characters.',
      },
      {
        label: 'Keyword in title',
        value:
          keyword && title.toLowerCase().includes(keyword.trim().toLowerCase())
            ? 'Yes'
            : 'No',
        ok: Boolean(
          keyword && title.toLowerCase().includes(keyword.trim().toLowerCase())
        ),
        hint: 'The main keyword belongs in the title, naturally.',
      },
      {
        label: 'Word count',
        value: `${words.toLocaleString()} words`,
        ok: words >= 300,
        hint: 'Thin pages rarely rank; 300+ useful words is a floor, not a target.',
      },
      {
        label: 'H1 headings (in pasted HTML)',
        value: body.includes('<') ? String(h1) : 'Paste HTML to check',
        ok: !body.includes('<') || h1 === 1,
        hint: 'Exactly one H1 per page.',
      },
      {
        label: 'Subheadings H2–H6',
        value: body.includes('<') ? String(headings) : 'Paste HTML to check',
        ok: !body.includes('<') || headings >= 2,
        hint: 'Break content into scannable sections.',
      },
      {
        label: 'Keyword density',
        value: keyword
          ? `${keywordUses} uses (${density.toFixed(2)}%)`
          : 'Enter a keyword',
        ok: !keyword || (density >= 0.5 && density <= 2.5),
        hint: 'Roughly 0.5–2.5% reads naturally; more looks stuffed.',
      },
    ];
  }, [title, description, keyword, body]);
  return (
    <div className="free-tool-body">
      <div className="free-tool-controls">
        <label>
          Page title
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Your page title"
          />
        </label>
        <label>
          Target keyword
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="e.g. netflix price in pakistan"
          />
        </label>
      </div>
      <label className="free-tool-field">
        Meta description
        <textarea
          className="free-tool-textarea"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>
      <label className="free-tool-field">
        Body text or HTML
        <textarea
          className="free-tool-textarea"
          rows={8}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Paste the article text, or the page HTML to also check headings"
        />
      </label>
      <ul className="free-tool-checks">
        {checks.map((check) => (
          <li key={check.label} className={check.ok ? 'is-ok' : 'is-warn'}>
            <strong>
              {check.ok ? '✓' : '⚠'} {check.label}:
            </strong>{' '}
            {check.value}
            <span>{check.hint}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FreeToolWidget({ slug }: { slug: string }) {
  switch (slug) {
    case 'background-remover':
      return <BackgroundRemover />;
    case 'image-compressor':
      return <ImageCompressor />;
    case 'image-resizer':
      return <ImageResizer />;
    case 'image-converter':
      return <ImageConverter />;
    case 'image-to-pdf':
      return <ImageToPdf />;
    case 'color-palette-generator':
      return <ColorPalette />;
    case 'word-counter':
      return <WordCounter />;
    case 'text-case-converter':
      return <TextCaseConverter />;
    case 'whatsapp-link-generator':
      return <WhatsappLinkGenerator />;
    case 'password-generator':
      return <PasswordGenerator />;
    case 'qr-code-generator':
      return <QrCodeGenerator />;
    case 'bmi-calculator':
      return <BmiCalculator />;
    case 'json-formatter':
      return <JsonFormatter />;
    case 'base64-encoder':
      return <Base64Tool />;
    case 'markdown-to-html':
      return <MarkdownToHtml />;
    case 'seo-analyzer':
      return <SeoAnalyzer />;
    default:
      return null;
  }
}

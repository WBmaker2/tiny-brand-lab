/**
 * 고정 레이아웃 안에 글자가 넘치지 않게 줄을 나누고 글자 크기를 줄인다.
 * 글자 폭 측정은 주입할 수 있어(테스트 결정성) DOM이 없어도 동작한다.
 */

export type MeasureText = (text: string, fontSize: number) => number;

export type FitTextOptions = {
  maxWidth: number;
  maxLines: number;
  baseSize: number;
  minSize: number;
  fontFamily?: string;
  fontWeight?: number;
  /** 글자 폭 측정 함수. 없으면 Canvas(브라우저) 또는 글자 종류별 어림값을 쓴다 */
  measure?: MeasureText;
  /** 크기를 줄이는 간격 (기본 2px) */
  step?: number;
};

export type FitTextResult = {
  fontSize: number;
  lines: string[];
  /** 최소 크기에서도 줄 수 안에 다 들어가지 못했을 때 true */
  overflow: boolean;
};

/** 한글은 1em, 영문 소문자는 약 0.55em으로 어림한다 (DOM이 없을 때만) */
export function heuristicMeasure(text: string, fontSize: number): number {
  let units = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (ch === " ") units += 0.3;
    else if (code >= 0x2e80) units += 1;
    else if (/[A-Z]/.test(ch)) units += 0.68;
    else if (/[a-z]/.test(ch)) units += 0.55;
    else if (/[0-9]/.test(ch)) units += 0.58;
    else units += 0.42;
  }
  return units * fontSize;
}

type CanvasContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

let sharedContext: CanvasContext | null | undefined;

function getCanvasContext(): CanvasContext | null {
  if (sharedContext !== undefined) return sharedContext;
  try {
    if (typeof document !== "undefined") {
      const canvas = document.createElement("canvas");
      sharedContext = canvas.getContext("2d");
    } else if (typeof OffscreenCanvas !== "undefined") {
      sharedContext = new OffscreenCanvas(8, 8).getContext("2d");
    } else {
      sharedContext = null;
    }
  } catch {
    sharedContext = null;
  }
  return sharedContext ?? null;
}

function createDefaultMeasure(fontFamily: string, fontWeight: number): MeasureText {
  const ctx = getCanvasContext();
  if (!ctx) {
    return (text, fontSize) => heuristicMeasure(text, fontSize);
  }
  return (text, fontSize) => {
    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    return ctx.measureText(text).width;
  };
}

function cleanForWrap(text: string): string {
  return text.replace(/[\u0000-\u001F\u007F]/g, "").replace(/\s+/g, " ").trim();
}

/** 한글처럼 띄어쓰기 없이 긴 낱말도 글자 단위로 줄을 바꿔가며 감싼다 */
export function wrapText(
  text: string,
  fontSize: number,
  maxWidth: number,
  measure: MeasureText,
): string[] {
  if (!text) return [""];
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";

  const pushCurrent = () => {
    if (current.length > 0) {
      lines.push(current);
      current = "";
    }
  };

  for (const word of words) {
    if (!word) continue;
    const candidate = current ? `${current} ${word}` : word;
    if (measure(candidate, fontSize) <= maxWidth) {
      current = candidate;
      continue;
    }
    pushCurrent();
    if (measure(word, fontSize) <= maxWidth) {
      current = word;
      continue;
    }
    // 낱말 하나가 한 줄을 넘으면 글자 단위로 쪼갠다
    let chunk = "";
    for (const ch of word) {
      const next = chunk + ch;
      if (chunk && measure(next, fontSize) > maxWidth) {
        lines.push(chunk);
        chunk = ch;
      } else {
        chunk = next;
      }
    }
    current = chunk;
  }
  pushCurrent();
  return lines.length > 0 ? lines : [""];
}

function truncateLastLine(lines: string[], maxWidth: number, fontSize: number, measure: MeasureText): string[] {
  const out = lines.slice();
  const lastIndex = out.length - 1;
  let last = out[lastIndex] ?? "";
  const ellipsis = "…";
  while (last.length > 0 && measure(last + ellipsis, fontSize) > maxWidth) {
    last = [...last].slice(0, -1).join("");
  }
  out[lastIndex] = `${last.trimEnd()}${ellipsis}`;
  return out;
}

/**
 * 글자가 maxWidth 안에 maxLines 줄로 들어오도록 글자 크기를 baseSize에서 minSize까지 줄인다.
 * 최소 크기로도 들어오지 못하면 마지막 줄을 "…"로 줄이고 overflow=true를 돌려준다.
 */
export function fitText(text: string, opts: FitTextOptions): FitTextResult {
  const maxWidth = Math.max(1, opts.maxWidth);
  const maxLines = Math.max(1, Math.floor(opts.maxLines));
  const baseSize = Math.max(1, opts.baseSize);
  const minSize = Math.max(1, Math.min(baseSize, opts.minSize));
  const step = Math.max(1, opts.step ?? 2);
  const cleaned = cleanForWrap(text);
  const measure =
    opts.measure ??
    createDefaultMeasure(opts.fontFamily ?? '"Gowun Dodum", sans-serif', opts.fontWeight ?? 400);

  if (!cleaned) {
    return { fontSize: baseSize, lines: [""], overflow: false };
  }

  for (let size = baseSize; size >= minSize; size -= step) {
    const lines = wrapText(cleaned, size, maxWidth, measure);
    const widest = Math.max(...lines.map((line) => measure(line, size)));
    if (lines.length <= maxLines && widest <= maxWidth) {
      return { fontSize: size, lines, overflow: false };
    }
  }

  // 최소 크기에서도 넘침
  const linesAtMin = wrapText(cleaned, minSize, maxWidth, measure);
  if (linesAtMin.length <= maxLines) {
    return { fontSize: minSize, lines: linesAtMin, overflow: false };
  }
  const visible = linesAtMin.slice(0, maxLines);
  return {
    fontSize: minSize,
    lines: truncateLastLine(visible, maxWidth, minSize, measure),
    overflow: true,
  };
}

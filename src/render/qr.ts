import qrcode from "qrcode-generator";

/**
 * 오프라인 QR 코드 생성 (qrcode-generator, MIT).
 * 외부 요청 없이 브라우저 안에서 QR 매트릭스를 만들고 SVG DOM으로 그린다.
 */

export function createQrMatrix(text: string): boolean[][] | null {
  const value = text.trim();
  if (!value) return null;
  try {
    const qr = qrcode(0, "M");
    qr.addData(value);
    qr.make();
    const count = qr.getModuleCount();
    const matrix: boolean[][] = [];
    for (let row = 0; row < count; row += 1) {
      const line: boolean[] = [];
      for (let col = 0; col < count; col += 1) line.push(qr.isDark(row, col));
      matrix.push(line);
    }
    return matrix;
  } catch {
    return null;
  }
}

const SVG_NS = "http://www.w3.org/2000/svg";

/** QR 코드를 자기완결 인라인 SVG로 그린다. 만들 수 없으면 null */
export function renderQrSvg(
  text: string,
  sizePx: number,
  options: { color?: string; background?: string } = {},
): SVGSVGElement | null {
  const matrix = createQrMatrix(text);
  if (!matrix) return null;
  const count = matrix.length;
  const margin = 2;
  const total = count + margin * 2;
  const color = options.color ?? "#111111";
  const background = options.background ?? "#ffffff";

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${total} ${total}`);
  svg.setAttribute("width", String(sizePx));
  svg.setAttribute("height", String(sizePx));
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.classList.add("tbl-qr");
  svg.style.display = "block";
  svg.style.width = `${sizePx}px`;
  svg.style.height = `${sizePx}px`;
  svg.style.flex = "none";

  const backdrop = document.createElementNS(SVG_NS, "rect");
  backdrop.setAttribute("width", String(total));
  backdrop.setAttribute("height", String(total));
  backdrop.setAttribute("fill", background);
  svg.appendChild(backdrop);

  let pathData = "";
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (matrix[row][col]) {
        pathData += `M${col + margin} ${row + margin}h1v1h-1z`;
      }
    }
  }
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", pathData);
  path.setAttribute("fill", color);
  path.setAttribute("shape-rendering", "crispEdges");
  svg.appendChild(path);
  return svg;
}

const SVG_NS = "http://www.w3.org/2000/svg";

/** 앱 로고(작은 간판 그림). public/icons/favicon.svg와 같은 모양이다 */
export function appLogoSvg(size: number): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 64 64");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.classList.add("app-logo");
  svg.innerHTML = `
    <rect x="2" y="2" width="60" height="60" rx="16" fill="#2B2D42"/>
    <rect x="10" y="13" width="44" height="25" rx="6" fill="#FFD166"/>
    <path d="M19 21h15M19 29h22" stroke="#2B2D42" stroke-width="4" stroke-linecap="round"/>
    <path d="M20 38v7M44 38v7" stroke="#FFD166" stroke-width="4" stroke-linecap="round"/>
    <path d="M16 53h32" stroke="#FFF8E7" stroke-width="4" stroke-linecap="round"/>
  `;
  return svg;
}

import { contrastRatio, formatRatio } from "../domain/contrast";
import { L } from "../i18n/lang";
import { effectiveTokens, paletteWarnings, type PaletteContrastIssue } from "../domain/palette";
import type { BrandProject, Settings } from "../domain/types";
import { h, replaceChildren } from "./dom";

export type ContrastBannerHandle = {
  el: HTMLElement;
  /** 대비가 낮으면 경고 배너와 [고치기] 버튼을 보여 준다 */
  sync: (project: BrandProject, settings: Settings) => void;
};

function describeIssue(issue: PaletteContrastIssue): string {
  if (issue.token === "text") {
    return L(
      `대비가 낮아요 (${formatRatio(issue.ratio)}) — 글자색과 배경색이 기준 ${issue.minRatio}:1보다 낮아 읽기 어려울 수 있어요.`,
      `Low contrast (${formatRatio(issue.ratio)}) — Text and background are below the ${issue.minRatio}:1 guideline, so it may be hard to read.`,
    );
  }
  return L(
    `포인트색 대비가 낮아요 (${formatRatio(issue.ratio)}) — 포인트색과 배경색이 기준 ${issue.minRatio}:1보다 낮아요.`,
    `Low accent contrast (${formatRatio(issue.ratio)}) — Accent and background are below the ${issue.minRatio}:1 guideline.`,
  );
}

/** 미리보기 위 대비 경고 배너. 고치기 버튼은 kit-editor가 넘겨준 fix를 부른다 */
export function createContrastBanner(options: {
  fix: (issue: PaletteContrastIssue) => void;
}): ContrastBannerHandle {
  const el = h("div", { class: "contrast-banner-slot" });

  const sync = (project: BrandProject, settings: Settings) => {
    replaceChildren(el);
    if (!settings.contrastWarnings) return;
    const tokens = effectiveTokens(project);
    const issue = paletteWarnings(tokens).find((item) => item.low);
    if (!issue) return;
    const fixButton = h("button", {
      type: "button",
      class: "btn btn--primary btn--sm btn-pulse contrast-banner__fix",
      text: L("고치기", "Fix"),
      attrs: {
        "aria-label":
          issue.token === "text"
            ? L("글자색을 읽기 쉬운 색으로 고치기", "Fix the text color to a more readable color")
            : L("포인트색을 읽기 쉬운 색으로 고치기", "Fix the accent color to a more readable color"),
        "data-testid": "fix-contrast",
      },
      on: { click: () => options.fix(issue) },
    });
    el.appendChild(
      h(
        "div",
        { class: "contrast-banner contrast-banner--warn", attrs: { role: "status", "data-testid": "contrast-banner" } },
        h("span", { class: "contrast-banner__icon", text: "!", attrs: { "aria-hidden": "true" } }),
        h("p", { class: "contrast-banner__text", text: describeIssue(issue) }),
        fixButton,
      ),
    );
  };

  return { el, sync };
}

/** 미리보기 도구 막대에 보여 줄 대비 상태 (통과/주의) */
export function contrastStatus(project: BrandProject): { ratioText: string; pass: boolean; label: string } {
  const tokens = effectiveTokens(project);
  const ratio = contrastRatio(tokens.text, tokens.background);
  const pass = ratio >= 4.5;
  return {
    ratioText: formatRatio(ratio),
    pass,
    label: pass
      ? L(`대비 ${formatRatio(ratio)} · AA 통과`, `Contrast ${formatRatio(ratio)} · AA pass`)
      : L(`대비 ${formatRatio(ratio)} · 기준 미달`, `Contrast ${formatRatio(ratio)} · Below AA`),
  };
}

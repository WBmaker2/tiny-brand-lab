import { describe, expect, it } from "vitest";
import { fitText, heuristicMeasure, wrapText } from "../../src/render/fit-text";

/** 테스트용 고정 측정기: 한글 1em, 영문 0.55em, 공백 0.3em */
const measure = (text: string, fontSize: number): number => {
  let units = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (ch === " ") units += 0.3;
    else if (code >= 0x2e80) units += 1;
    else units += 0.55;
  }
  return units * fontSize;
};

describe("fitText", () => {
  it("빈 문자열은 기본 크기 한 줄로 돌려준다", () => {
    expect(fitText("", { maxWidth: 100, maxLines: 2, baseSize: 40, minSize: 20, measure })).toEqual({
      fontSize: 40,
      lines: [""],
      overflow: false,
    });
    expect(fitText("   ", { maxWidth: 100, maxLines: 2, baseSize: 40, minSize: 20, measure }).overflow).toBe(false);
  });

  it("짧은 글자는 기본 크기를 유지한다", () => {
    const result = fitText("구름팝", { maxWidth: 300, maxLines: 1, baseSize: 48, minSize: 20, measure });
    expect(result.fontSize).toBe(48);
    expect(result.lines).toEqual(["구름팝"]);
    expect(result.overflow).toBe(false);
  });

  it("긴 이름은 글자 크기를 줄여 한 줄에 맞춘다", () => {
    const name = "가나다라마바사아자차카타"; // 12자
    const result = fitText(name, { maxWidth: 480, maxLines: 1, baseSize: 72, minSize: 24, measure });
    expect(result.overflow).toBe(false);
    expect(result.lines).toHaveLength(1);
    expect(result.lines[0]).toBe(name);
    expect(result.fontSize).toBeLessThan(72);
    expect(result.fontSize).toBeGreaterThanOrEqual(24);
    expect(measure(result.lines[0], result.fontSize)).toBeLessThanOrEqual(480);
  });

  it("긴 슬로건(30자)은 여러 줄로 나누고 maxLines 안에 맞춘다", () => {
    const slogan = "구름처럼 가벼운 팝콘 한입 그리고 매일 한 조각 행복한 우리 가게";
    const result = fitText(slogan, { maxWidth: 360, maxLines: 2, baseSize: 30, minSize: 16, measure });
    expect(result.overflow).toBe(false);
    expect(result.lines.length).toBeLessThanOrEqual(2);
    for (const line of result.lines) {
      expect(measure(line, result.fontSize)).toBeLessThanOrEqual(360);
    }
  });

  it("한글과 영문이 섞여도 줄바꿈과 크기 조절이 된다", () => {
    const text = "Tiny Brand Lab 브랜드 간판 연구소";
    const result = fitText(text, { maxWidth: 200, maxLines: 2, baseSize: 32, minSize: 12, measure });
    expect(result.overflow).toBe(false);
    expect(result.lines.length).toBeLessThanOrEqual(2);
    expect(result.lines.join(" ").replace(/\s+/g, " ")).toBe(text);
  });

  it("공백 없는 긴 영문 낱말도 글자 단위로 줄을 바꾼다", () => {
    const result = fitText("popcornpopcornpopcorn", { maxWidth: 150, maxLines: 2, baseSize: 30, minSize: 10, measure });
    expect(result.overflow).toBe(false);
    expect(result.lines.length).toBeLessThanOrEqual(2);
    for (const line of result.lines) {
      expect(measure(line, result.fontSize)).toBeLessThanOrEqual(150);
    }
  });

  it("최소 크기로도 들어가지 않으면 maxLines로 자르고 overflow=true, 마지막 줄에 …", () => {
    const text = "가".repeat(120);
    const result = fitText(text, { maxWidth: 100, maxLines: 2, baseSize: 40, minSize: 20, measure });
    expect(result.overflow).toBe(true);
    expect(result.fontSize).toBe(20);
    expect(result.lines).toHaveLength(2);
    expect(result.lines[1].endsWith("…")).toBe(true);
    for (const line of result.lines) {
      expect(measure(line, result.fontSize)).toBeLessThanOrEqual(100);
    }
  });

  it("기본 측정기(heuristic)로도 동작한다", () => {
    const result = fitText("구름팝", { maxWidth: 300, maxLines: 1, baseSize: 48, minSize: 20 });
    expect(result.overflow).toBe(false);
    expect(result.lines).toEqual(["구름팝"]);
    expect(heuristicMeasure("가나다", 10)).toBe(30);
  });

  it("제어문자와 연속 공백을 정리한다", () => {
    const result = fitText("  구름\u0000   팝  ", { maxWidth: 300, maxLines: 1, baseSize: 40, minSize: 20, measure });
    expect(result.lines).toEqual(["구름 팝"]);
  });
});

describe("wrapText", () => {
  it("줄마다 maxWidth를 넘지 않는다", () => {
    const lines = wrapText("가나다 라마바 사아자 차카타", 20, 120, measure);
    expect(lines.join(" ")).toBe("가나다 라마바 사아자 차카타");
    for (const line of lines) {
      expect(measure(line, 20)).toBeLessThanOrEqual(120);
    }
  });
});

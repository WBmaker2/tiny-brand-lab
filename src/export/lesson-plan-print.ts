import { loadFontPair, waitForFontsReady } from "../app/fonts";
import { L } from "../i18n/lang";
import { fitTextBlock } from "../render/base";
import { bodyFontStack, makeDiv, titleFontStack } from "../render/brand-mark";
import { printSheet } from "./print";

const INK = "#2b2d42";
const SOFT = "#55586c";
const LINE = "#e6d8bb";

export type LessonPlanRow = { session: string; topic: string; activity: string; tip: string };

/** 현재 언어에 맞는 차시별 수업 계획 행 (렌더 시점에 생성) */
export function lessonPlanRows(): LessonPlanRow[] {
  return [
    {
      session: L("1차시", "Session 1"),
      topic: L("브랜드 이해와 조사", "Understanding brands & research"),
      activity: L(
        "좋아하는 가게·부스의 이름·색·글자·심볼이 주는 느낌 이야기하기. 업종과 손님, 전하고 싶은 느낌 정하기.",
        "Talk about how a favorite shop's name, colors, fonts, and symbol feel. Decide your industry, customers, and the feeling to share.",
      ),
      tip: L(
        "브랜드 가이드 카드 예시를 보여 주고, 유명 브랜드를 따라 하지 않는다는 약속하기.",
        "Show the Brand Guide Card example and agree not to copy famous brands.",
      ),
    },
    {
      session: L("2차시", "Session 2"),
      topic: L("이름 정하기(네이밍)", "Naming"),
      activity: L(
        "키워드 2개와 분위기를 골라 이름 후보 5개 만들기. ‘다른 느낌 보기’로 변형을 비교하고 모둠 토의로 하나 고르기.",
        "Pick 2 keywords and a mood, make 5 name candidates, compare variations with “Another feel,” and choose one as a group.",
      ),
      tip: L(
        "후보 비교 카드(5개)를 인쇄해 손들기 투표를 해도 좋아요.",
        "You can print the 5-candidate sheet and vote by raising hands.",
      ),
    },
    {
      session: L("3차시", "Session 3"),
      topic: L("브랜드 아이덴티티(키트)", "Brand identity (kit)"),
      activity: L(
        "슬로건·팔레트·폰트·심볼·워드마크 배치 고르기. 대비 경고를 ‘고치기’로 해결하고 흑백·색각 미리보기로 확인하기.",
        "Choose slogan, palette, fonts, symbol, and wordmark layout. Fix contrast warnings and check grayscale and color-blind previews.",
      ),
      tip: L(
        "브랜드 기획서에 선택 이유를 적게 해요.",
        "Write the reasons for your choices in the Brand Planning Worksheet.",
      ),
    },
    {
      session: L("4차시", "Session 4"),
      topic: L("응용 템플릿 제작", "Applying templates"),
      activity: L(
        "간판·로고 카드·명함·메뉴판·포스터·SNS 스토리·현수막 중 필요한 것 2~3개를 골라 완성하기.",
        "Pick 2–3 you need from sign, logo card, business card, menu, poster, SNS story, and banner, and finish them.",
      ),
      tip: L(
        "포스터에는 프로그램(시간표)과 QR 링크를 넣어 볼 수 있어요.",
        "Posters can include a program (schedule) and a QR link.",
      ),
    },
    {
      session: L("5차시", "Session 5"),
      topic: L("저장·인쇄·전시 준비", "Saving, printing & display prep"),
      activity: L(
        "PNG 저장과 A4 인쇄(PDF 저장)로 결과물 내기. 브랜드 가이드 카드·기획서 워크시트를 포트폴리오로 정리하기.",
        "Export as PNG and print on A4 (Save as PDF). Compile the Brand Guide Card and worksheet into a portfolio.",
      ),
      tip: L(
        "인쇄 창에서 ‘PDF로 저장’을 고르면 파일로 남길 수 있어요.",
        "Choose “Save as PDF” in the print dialog to keep a file.",
      ),
    },
    {
      session: L("6차시", "Session 6"),
      topic: L("발표와 상표 확인", "Presentation & trademark check"),
      activity: L(
        "모둠별 발표 후 상표 검색 체크리스트로 이름 중복 확인하기. 모둠 비교 보드로 친구들의 브랜드를 비교하기.",
        "Present as a group, then check name conflicts with the trademark checklist. Compare classmates' brands on the Group Comparison Board.",
      ),
      tip: L(
        "공식 상표 검색(특허청 키프리스 등)에서 직접 확인하고, 이 활동이 법률 자문이 아님을 안내해요.",
        "Check directly on an official trademark search (e.g. KIPRIS); explain this is not legal advice.",
      ),
    },
  ];
}

/** 차시별 수업 계획 인쇄 시트 (A4 세로 1장) */
export function renderLessonPlanSheet(): HTMLElement {
  const titleFamily = titleFontStack("clean");
  const bodyFamily = bodyFontStack("clean");
  const page = makeDiv("tbl-sheet-print tbl-lesson-plan", {
    width: "794px",
    height: "1123px",
    background: "#fffdf7",
    color: INK,
    padding: "40px 48px 30px",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    fontFamily: bodyFamily,
  });
  page.style.printColorAdjust = "exact";

  const kicker = document.createElement("span");
  kicker.textContent = L("브랜드 간판 연구소 · 교사 수업 자료", "Tiny Brand Lab · Teacher Lesson Plan");
  Object.assign(kicker.style, { fontSize: "13px", fontWeight: "700", color: "#7a5310" });
  const heading = fitTextBlock(L("브랜드 만들기 프로젝트 수업 계획 (4~6차시)", "Brand Building Project Lesson Plan (4–6 sessions)"), {
    maxWidth: 694,
    maxLines: 1,
    baseSize: 28,
    minSize: 18,
    fontFamily: titleFamily,
    color: INK,
    lineHeight: 1.2,
  });
  const lead = document.createElement("p");
  lead.textContent = L(
    "미술·창의적 체험활동·진로(창업) 수업에서 모둠별 브랜드를 30분 안에 완성하고 전시·발표까지 이어 가는 흐름이에요. 차시는 학급 상황에 맞게 4차시로 줄이거나 6차시로 늘릴 수 있어요.",
    "A flow for completing a group brand in 30 minutes and carrying it through to display and presentation in art, creative activities, or career (entrepreneurship) class. You can shorten it to 4 sessions or extend it to 6 to fit your class.",
  );
  Object.assign(lead.style, { margin: "0 0 4px", fontSize: "14px", lineHeight: "1.55", color: SOFT });
  page.append(kicker, heading.el, lead);

  const table = makeDiv("tbl-lesson-plan__rows", {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    flex: "1 1 auto",
    minHeight: "0",
  });
  for (const [index, row] of lessonPlanRows().entries()) {
    const item = makeDiv("", {
      flex: "1 1 0",
      minHeight: "0",
      display: "grid",
      gridTemplateColumns: "64px 140px 1fr 1fr",
      gap: "10px",
      alignItems: "stretch",
      border: `1.5px solid ${LINE}`,
      borderRadius: "12px",
      padding: "8px 12px",
      background: index % 2 === 0 ? "#ffffff" : "#fbf7ee",
      boxSizing: "border-box",
      overflow: "hidden",
    });
    const session = document.createElement("span");
    session.textContent = row.session;
    Object.assign(session.style, {
      fontFamily: titleFamily,
      fontSize: "16px",
      color: INK,
      fontWeight: "400",
      alignSelf: "center",
    });
    item.appendChild(session);
    const cells: Array<{ text: string; family: string; color: string; width: number }> = [
      { text: row.topic, family: titleFamily, color: INK, width: 132 },
      { text: row.activity, family: bodyFamily, color: INK, width: 212 },
      { text: row.tip, family: bodyFamily, color: SOFT, width: 212 },
    ];
    for (const cell of cells) {
      const block = fitTextBlock(cell.text, {
        maxWidth: cell.width,
        maxLines: 4,
        baseSize: 13.5,
        minSize: 10,
        fontFamily: cell.family,
        color: cell.color,
        lineHeight: 1.42,
      });
      item.appendChild(block.el);
    }
    table.appendChild(item);
  }
  page.appendChild(table);

  const footer = makeDiv("", {
    display: "flex",
    flexDirection: "column",
    gap: "3px",
    borderTop: `1.5px solid ${LINE}`,
    paddingTop: "8px",
    flex: "none",
  });
  for (const line of [
    L(
      "평가 관찰 포인트(점수 없음): 키워드·분위기를 이름과 키트에 반영했는가 · 선택 이유를 설명하는가 · 대비를 고쳤는가 · 상표 확인을 실천했는가 · 모둠 의견을 조율했는가",
      "Observation points (no scoring): Did they apply keywords and mood to the name and kit? · Can they explain their choices? · Did they fix contrast? · Did they check trademarks? · Did they coordinate group opinions?",
    ),
    L(
      "※ 이름 후보는 아이디어용이며, 앱은 일부 유명 상표·비속어만 자동으로 거릅니다. 실제 상표 검색은 공식 검색 사이트에서 직접 확인해야 하고, 이 활동은 법률 자문이 아니에요.",
      "※ Name candidates are ideas only, and the app only screens some famous trademarks and profanity automatically. Verify trademarks yourself on official search sites; this activity is not legal advice.",
    ),
  ]) {
    const p = document.createElement("p");
    p.textContent = line;
    Object.assign(p.style, { margin: "0", fontSize: "11.5px", lineHeight: "1.45", color: SOFT });
    footer.appendChild(p);
  }
  page.appendChild(footer);
  return page;
}

export async function printLessonPlanSheet(): Promise<void> {
  await loadFontPair("clean");
  await waitForFontsReady();
  printSheet(renderLessonPlanSheet(), "lesson-plan");
}

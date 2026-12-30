import { loadFontPair, waitForFontsReady } from "../app/fonts";
import { printSheet } from "../export/print";
import { bodyFontStack, makeDiv, titleFontStack } from "../render/brand-mark";
import { appLogoSvg } from "./app-logo";
import { h } from "./dom";
import { openModal } from "./modal";

/** 교사 수업 가이드: 40분 흐름, 발표 질문, 평가 관찰 포인트(점수 없음), 상표 검색 체크리스트 */

function printChecklistSheet(): HTMLElement {
  const titleFamily = titleFontStack("clean");
  const bodyFamily = bodyFontStack("clean");
  const page = makeDiv("tbl-sheet-print tbl-checklist-sheet", {
    width: "794px",
    height: "1123px",
    background: "#fffdf7",
    color: "#2b2d42",
    padding: "46px 54px 38px",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    fontFamily: bodyFamily,
    position: "relative",
    overflow: "hidden",
  });
  page.style.printColorAdjust = "exact";

  const top = makeDiv("", { display: "flex", alignItems: "center", gap: "10px", flex: "none" });
  top.append(appLogoSvg(34));
  const topLabel = document.createElement("span");
  topLabel.textContent = "브랜드 간판 연구소 · 교사 수업 자료";
  Object.assign(topLabel.style, { fontSize: "13px", fontWeight: "700", color: "#7a5310" });
  top.appendChild(topLabel);

  const heading = document.createElement("h1");
  heading.textContent = "상표 검색 체크리스트";
  Object.assign(heading.style, {
    margin: "0",
    fontFamily: titleFamily,
    fontSize: "36px",
    lineHeight: "1.2",
  });
  const lead = document.createElement("p");
  lead.textContent =
    "이름 후보는 아이디어예요. 실제로 간판·메뉴판·홍보물에 쓰기 전에 아래 순서대로 확인해요. 모둠원이 함께 확인하고 네모에 표시하세요.";
  Object.assign(lead.style, { margin: "0", fontSize: "15px", lineHeight: "1.55" });

  // 이름 후보 적기
  const namesBox = makeDiv("", {
    border: "2px solid #e6d8bb",
    borderRadius: "18px",
    padding: "12px 18px 16px",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    flex: "none",
  });
  const namesTitle = document.createElement("h2");
  namesTitle.textContent = "1. 우리 모둠 이름 후보를 적어요";
  Object.assign(namesTitle.style, { margin: "0", fontFamily: titleFamily, fontSize: "19px" });
  namesBox.appendChild(namesTitle);
  for (let i = 1; i <= 5; i += 1) {
    const row = makeDiv("", { display: "flex", alignItems: "center", gap: "10px" });
    const num = document.createElement("span");
    num.textContent = String(i);
    Object.assign(num.style, {
      width: "24px",
      height: "24px",
      borderRadius: "50%",
      background: "#2b2d42",
      color: "#ffd166",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: "13px",
      flex: "none",
    });
    const line = makeDiv("", { flex: "1 1 auto", height: "30px", borderBottom: "1.5px solid #c9b58c" });
    row.append(num, line);
    namesBox.appendChild(row);
  }
  page.append(top, heading, lead, namesBox);

  // 체크리스트
  const checkTitle = document.createElement("h2");
  checkTitle.textContent = "2. 아래 항목을 하나씩 확인해요";
  Object.assign(checkTitle.style, { margin: "6px 0 0", fontFamily: titleFamily, fontSize: "19px" });
  page.appendChild(checkTitle);

  const items = [
    "공식 상표 검색(특허청 키프리스 등)에서 같은 이름이 있는지 찾아봤어요.",
    "이름이 비슷하게 들리거나 글자 하나만 다른 상표도 확인했어요.",
    "우리와 같은 업종·같은 상품의 상표가 있는지 확인했어요.",
    "가게 이름(상호)과 인터넷 주소(도메인), SNS 아이디가 겹치지 않는지 확인했어요.",
    "유명 브랜드·캐릭터·다른 학교나 가게의 이름을 따라 하지 않았어요.",
    "이름·로고가 다른 브랜드와 닮았다는 이야기를 들으면 다른 후보로 바꿀 준비가 되어 있어요.",
  ];
  const list = makeDiv("", { display: "flex", flexDirection: "column", gap: "9px" });
  for (const text of items) {
    const row = makeDiv("", {
      display: "flex",
      alignItems: "flex-start",
      gap: "10px",
      border: "1.5px solid #e6d8bb",
      borderRadius: "12px",
      padding: "9px 12px",
      background: "#ffffff",
    });
    const box = makeDiv("", {
      width: "22px",
      height: "22px",
      border: "2.5px solid #2b2d42",
      borderRadius: "6px",
      flex: "none",
      boxSizing: "border-box",
      marginTop: "1px",
    });
    const label = document.createElement("span");
    label.textContent = text;
    Object.assign(label.style, { fontSize: "15px", lineHeight: "1.5" });
    row.append(box, label);
    list.appendChild(row);
  }
  page.appendChild(list);

  // 최종 정하기
  const finalBox = makeDiv("", {
    border: "2px solid #2b2d42",
    borderRadius: "18px",
    padding: "14px 18px",
    display: "flex",
    alignItems: "center",
    gap: "12px",
    marginTop: "4px",
    flex: "none",
  });
  const finalLabel = document.createElement("span");
  finalLabel.textContent = "확인을 마쳤다면, 우리가 쓸 이름:";
  Object.assign(finalLabel.style, { fontSize: "16px", fontWeight: "700", flex: "none" });
  const finalLine = makeDiv("", { flex: "1 1 auto", height: "34px", borderBottom: "2px solid #2b2d42" });
  finalBox.append(finalLabel, finalLine);
  page.appendChild(finalBox);

  const note = document.createElement("p");
  note.textContent =
    "※ 이 앱은 이름 후보가 유명 상표·캐릭터·비속어 등에 걸리지 않는지 일부만 자동으로 거릅니다. 실제 상표 검색은 공식 검색 사이트에서 직접 확인해야 해요. 이 활동은 법률 자문이 아니에요.";
  Object.assign(note.style, {
    margin: "auto 0 0",
    fontSize: "12.5px",
    lineHeight: "1.5",
    color: "#55586c",
  });
  page.appendChild(note);
  return page;
}

export async function printTrademarkChecklist(): Promise<void> {
  await loadFontPair("clean");
  await waitForFontsReady();
  printSheet(printChecklistSheet(), "checklist");
}

function helpSection(title: string, ...children: Array<Node | string>): HTMLElement {
  return h("section", { class: "help-section" }, h("h3", { text: title }), ...children);
}

export function openTeacherGuideDialog(): void {
  const content = h(
    "div",
    { class: "help" },
    helpSection(
      "40분 수업 흐름",
      h(
        "ol",
        { class: "help-list help-list--numbered" },
        h("li", { text: "도입 (5분): 브랜드란 무엇일까? — 가게 이름·색·글자·심볼이 주는 느낌 이야기하기. 좋아하는 가게의 간판을 떠올려 보기." }),
        h("li", { text: "이름 정하기 (10분): 업종·키워드 2개·분위기를 고르고 후보 5개를 비교해 모둠 토의로 하나를 고르기(또는 직접 정하기). ‘다른 느낌 보기’로 변형을 비교해도 좋아요." }),
        h("li", { text: "브랜드 키트 만들기 (10분): 슬로건·팔레트·폰트·심볼을 고르고, 대비 경고가 뜨면 ‘고치기’로 읽기 쉬운 색으로 바꾸기. 왜 그 색·글자를 골랐는지 한 줄 메모하기." }),
        h("li", { text: "템플릿 제작 (10분): 간판·로고 카드·메뉴판·포스터·브랜드 가이드 카드 중 필요한 것을 골라 완성하고 PNG 저장 또는 A4 인쇄(PDF)로 내기." }),
        h("li", { text: "발표와 상표 확인 (5분): 모둠별로 브랜드 가이드 카드를 발표하고, ‘상표 검색 체크리스트’로 이름이 겹치지 않는지 확인하는 과제를 안내하기." }),
      ),
    ),
    helpSection(
      "발표 질문",
      h(
        "ul",
        { class: "help-list" },
        h("li", { text: "우리 이름에는 어떤 키워드와 분위기가 담겨 있나요?" }),
        h("li", { text: "대표색과 폰트를 고른 이유는 무엇인가요? 어떤 느낌을 주고 싶었나요?" }),
        h("li", { text: "대비 경고를 고쳤다면, 고치기 전과 후는 어떻게 달라 보였나요?" }),
        h("li", { text: "간판·메뉴판·포스터 중 손님이 가장 먼저 보게 되는 것은 무엇일까요?" }),
        h("li", { text: "이 이름이 이미 다른 가게에서 쓰이고 있다면 어떻게 해야 할까요?" }),
      ),
    ),
    helpSection(
      "평가 관찰 포인트 (점수 없음)",
      h(
        "ul",
        { class: "help-list" },
        h("li", { text: "키워드와 분위기가 이름·슬로건에 반영되었는가?" }),
        h("li", { text: "팔레트·폰트·심볼 선택을 자기 말로 설명하는가?" }),
        h("li", { text: "대비 경고를 확인하고 읽기 쉬운 방향으로 고쳤는가?" }),
        h("li", { text: "이름을 정할 때 상표·상호 중복 확인의 필요성을 이해하고 실천하려 했는가?" }),
        h("li", { text: "모둠원의 의견을 듣고 이유를 들어 조율했는가?" }),
      ),
    ),
    helpSection(
      "상표 검색 체크리스트",
      h("p", {
        text: "이름을 실제로 쓰기 전에 확인할 6가지를 적은 A4 한 장짜리 카드예요. 모둠별로 나눠 주거나 과제로 낼 수 있어요.",
      }),
      h(
        "div",
        { class: "callout callout--warn" },
        h("p", {
          text: "이 앱은 이름 후보가 유명 상표·캐릭터·비속어 등에 걸리지 않는지 일부만 자동으로 거릅니다. 모든 상표를 확인하지 않으며, 실제 상표 검색은 공식 검색 사이트(특허청 키프리스 등)에서 직접 확인해야 합니다. 이 활동은 법률 자문이 아니에요.",
        }),
      ),
      h(
        "div",
        { class: "modal__inline-actions" },
        h("button", {
          type: "button",
          class: "btn btn--primary btn--sm",
          text: "상표 검색 체크리스트 인쇄 (A4)",
          attrs: { "data-testid": "print-checklist" },
          on: {
            click: () => {
              void printTrademarkChecklist().catch((error) => {
                console.error(error);
              });
            },
          },
        }),
      ),
    ),
    helpSection(
      "수업 운영 팁",
      h(
        "ul",
        { class: "help-list" },
        h("li", { text: "같은 키워드로 분위기만 바꿔 4개 모둠이 간판을 만들면 색·글자·이름이 주는 느낌을 비교하기 좋아요." }),
        h("li", { text: "브랜드는 이 기기 브라우저에만 저장돼요. 공용 기기에서는 홈 아래 ‘전체 삭제’로 정리하세요." }),
        h("li", { text: "인쇄 창에서 ‘PDF로 저장’을 고르면 파일로 남길 수 있어요." }),
      ),
    ),
  );
  openModal({
    title: "교사 수업 가이드",
    size: "lg",
    content,
    buttons: [{ label: "닫기", variant: "primary" }],
  });
}

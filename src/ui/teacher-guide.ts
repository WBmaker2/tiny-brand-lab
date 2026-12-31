import { loadFontPair, waitForFontsReady } from "../app/fonts";
import { printLessonPlanSheet } from "../export/lesson-plan-print";
import { printSheet } from "../export/print";
import { L } from "../i18n/lang";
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
  topLabel.textContent = L("브랜드 간판 연구소 · 교사 수업 자료", "Tiny Brand Lab · Teacher materials");
  Object.assign(topLabel.style, { fontSize: "13px", fontWeight: "700", color: "#7a5310" });
  top.appendChild(topLabel);

  const heading = document.createElement("h1");
  heading.textContent = L("상표 검색 체크리스트", "Trademark Search Checklist");
  Object.assign(heading.style, {
    margin: "0",
    fontFamily: titleFamily,
    fontSize: "36px",
    lineHeight: "1.2",
  });
  const lead = document.createElement("p");
  lead.textContent = L(
    "이름 후보는 아이디어예요. 실제로 간판·메뉴판·홍보물에 쓰기 전에 아래 순서대로 확인해요. 모둠원이 함께 확인하고 네모에 표시하세요.",
    "Name ideas are just a start. Before using a name on a sign, menu, or promotional material, check the steps below. Review them together as a group and tick each box.",
  );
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
  namesTitle.textContent = L("1. 우리 모둠 이름 후보를 적어요", "1. Write down our group's name ideas");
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
  checkTitle.textContent = L("2. 아래 항목을 하나씩 확인해요", "2. Check each item below");
  Object.assign(checkTitle.style, { margin: "6px 0 0", fontFamily: titleFamily, fontSize: "19px" });
  page.appendChild(checkTitle);

  const items = [
    L(
      "공식 상표 검색(특허청 키프리스 등)에서 같은 이름이 있는지 찾아봤어요.",
      "We searched official trademark databases (e.g. KIPRIS) for the same name.",
    ),
    L(
      "이름이 비슷하게 들리거나 글자 하나만 다른 상표도 확인했어요.",
      "We also checked trademarks that sound similar or differ by only one letter.",
    ),
    L(
      "우리와 같은 업종·같은 상품의 상표가 있는지 확인했어요.",
      "We checked for trademarks in the same industry or for the same goods.",
    ),
    L(
      "가게 이름(상호)과 인터넷 주소(도메인), SNS 아이디가 겹치지 않는지 확인했어요.",
      "We checked that the business name, domain, and SNS handle are not already taken.",
    ),
    L(
      "유명 브랜드·캐릭터·다른 학교나 가게의 이름을 따라 하지 않았어요.",
      "We did not copy a famous brand, character, or another school's or shop's name.",
    ),
    L(
      "이름·로고가 다른 브랜드와 닮았다는 이야기를 들으면 다른 후보로 바꿀 준비가 되어 있어요.",
      "We are ready to switch to another idea if someone says our name or logo resembles another brand.",
    ),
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
  finalLabel.textContent = L("확인을 마쳤다면, 우리가 쓸 이름:", "Once we've finished checking, the name we'll use:");
  Object.assign(finalLabel.style, { fontSize: "16px", fontWeight: "700", flex: "none" });
  const finalLine = makeDiv("", { flex: "1 1 auto", height: "34px", borderBottom: "2px solid #2b2d42" });
  finalBox.append(finalLabel, finalLine);
  page.appendChild(finalBox);

  const note = document.createElement("p");
  note.textContent = L(
    "※ 이 앱은 이름 후보가 유명 상표·캐릭터·비속어 등에 걸리지 않는지 일부만 자동으로 거릅니다. 실제 상표 검색은 공식 검색 사이트에서 직접 확인해야 해요. 이 활동은 법률 자문이 아니에요.",
    "※ This app only automatically filters some name ideas that resemble famous trademarks, characters, or profanity. Always check official trademark search sites yourself. This activity is not legal advice.",
  );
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
      L("40분 수업 흐름", "40-minute lesson flow"),
      h(
        "ol",
        { class: "help-list help-list--numbered" },
        h("li", {
          text: L(
            "도입 (5분): 브랜드란 무엇일까? — 가게 이름·색·글자·심볼이 주는 느낌 이야기하기. 좋아하는 가게의 간판을 떠올려 보기.",
            "Warm-up (5 min): What is a brand? Talk about the feeling a shop's name, colors, lettering, and symbol give. Think of a favorite shop sign.",
          ),
        }),
        h("li", {
          text: L(
            "이름 정하기 (10분): 업종·키워드 2개·분위기를 고르고 후보 5개를 비교해 모둠 토의로 하나를 고르기(또는 직접 정하기). ‘다른 느낌 보기’로 변형을 비교해도 좋아요.",
            "Choosing a name (10 min): Pick a category, two keywords, and a vibe, then compare the 5 ideas and choose one as a group (or name it yourself). Try ‘Another vibe’ to compare variations.",
          ),
        }),
        h("li", {
          text: L(
            "브랜드 키트 만들기 (10분): 슬로건·팔레트·폰트·심볼을 고르고, 대비 경고가 뜨면 ‘고치기’로 읽기 쉬운 색으로 바꾸기. 왜 그 색·글자를 골랐는지 한 줄 메모하기.",
            "Building the brand kit (10 min): Choose a slogan, palette, font, and symbol, and if a contrast warning appears, press ‘Fix’ for an easier-to-read color. Write a one-line note on why you chose those colors and lettering.",
          ),
        }),
        h("li", {
          text: L(
            "템플릿 제작 (10분): 간판·로고 카드·명함·메뉴판·포스터·SNS 스토리·현수막·브랜드 가이드 카드 중 필요한 것을 골라 완성하고 PNG 저장 또는 A4 인쇄(PDF)로 내기.",
            "Making templates (10 min): Pick what you need from Sign, Logo Card, Business Card, Menu, Poster, SNS Story, Banner, and Brand Guide card, finish it, and save as PNG or print on A4 (PDF).",
          ),
        }),
        h("li", {
          text: L(
            "발표와 상표 확인 (5분): 모둠별로 브랜드 가이드 카드를 발표하고, ‘상표 검색 체크리스트’로 이름이 겹치지 않는지 확인하는 과제를 안내하기.",
            "Presentation and trademark check (5 min): Each group presents its brand guide card, then assign the ‘Trademark Search Checklist’ to confirm the name isn't already taken.",
          ),
        }),
      ),
    ),
    helpSection(
      L("4~6차시 프로젝트 흐름", "4–6 period project flow"),
      h("p", {
        text: L(
          "30분 원샷 수업이 아니라 단원으로 이어 갈 때 쓰는 차시별 흐름이에요. 학급 상황에 맞게 4차시로 줄이거나 6차시로 늘릴 수 있어요.",
          "Use this period-by-period flow when the project runs as a unit rather than a single 30-minute lesson. Adjust it to 4 or 6 periods to fit your class.",
        ),
      }),
      h(
        "ol",
        { class: "help-list help-list--numbered" },
        h("li", {
          text: L(
            "1차시 · 브랜드 이해와 조사: 좋아하는 가게·부스의 이름·색·글자·심볼이 주는 느낌 이야기하기, 업종과 손님 정하기.",
            "Period 1 · Understanding brands and research: Discuss the feeling a favorite shop or booth's name, colors, lettering, and symbol give, and decide on a category and customers.",
          ),
        }),
        h("li", {
          text: L(
            "2차시 · 이름 정하기: 키워드 2개와 분위기로 후보 5개를 만들고 ‘다른 느낌 보기’ 변형을 비교해 모둠 토의로 고르기. 후보 비교 카드 인쇄로 투표해도 좋아요.",
            "Period 2 · Choosing a name: Create 5 ideas from two keywords and a vibe, compare variations with ‘Another vibe’, and choose as a group. You can also vote with printed name comparison cards.",
          ),
        }),
        h("li", {
          text: L(
            "3차시 · 브랜드 아이덴티티: 슬로건·팔레트·폰트·심볼·배치를 고르고, 대비 경고를 ‘고치기’로 해결하기. 흑백·색각 미리보기로 읽기 쉬움 확인하기.",
            "Period 3 · Brand identity: Choose a slogan, palette, font, symbol, and layout, and resolve contrast warnings with ‘Fix’. Check readability with grayscale and color-vision previews.",
          ),
        }),
        h("li", {
          text: L(
            "4차시 · 응용 템플릿 제작: 간판·로고 카드·명함·메뉴판·포스터·SNS 스토리·현수막 중 필요한 것 2~3개 완성하기(포스터에는 프로그램과 QR 링크도).",
            "Period 4 · Making applied templates: Complete 2–3 items from Sign, Logo Card, Business Card, Menu, Poster, SNS Story, and Banner (include the schedule and QR link on posters).",
          ),
        }),
        h("li", {
          text: L(
            "5차시 · 저장·인쇄·전시 준비: PNG 저장과 A4 인쇄(PDF)로 결과물을 내고, 브랜드 가이드 카드·기획서 워크시트를 포트폴리오로 정리하기.",
            "Period 5 · Saving, printing, and exhibition prep: Export PNGs and A4 prints (PDF), and organize the brand guide card and plan worksheet into a portfolio.",
          ),
        }),
        h("li", {
          text: L(
            "6차시 · 발표와 상표 확인: 모둠별 발표 후 상표 검색 체크리스트로 이름 중복을 확인하고, 모둠 비교 보드로 친구들의 브랜드를 비교하기.",
            "Period 6 · Presentation and trademark check: After group presentations, check for duplicate names with the Trademark Search Checklist and compare classmates' brands on the Group Comparison Board.",
          ),
        }),
      ),
      h(
        "div",
        { class: "modal__inline-actions" },
        h("button", {
          type: "button",
          class: "btn btn--primary btn--sm",
          text: L("차시별 수업 계획 인쇄 (A4)", "Print lesson plan (A4)"),
          attrs: { "data-testid": "print-lesson-plan" },
          on: {
            click: () => {
              void printLessonPlanSheet().catch((error) => {
                console.error(error);
              });
            },
          },
        }),
      ),
    ),
    helpSection(
      L("발표 질문", "Presentation questions"),
      h(
        "ul",
        { class: "help-list" },
        h("li", { text: L("우리 이름에는 어떤 키워드와 분위기가 담겨 있나요?", "What keywords and vibe are in our name?") }),
        h("li", {
          text: L(
            "대표색과 폰트를 고른 이유는 무엇인가요? 어떤 느낌을 주고 싶었나요?",
            "Why did you choose the main color and font? What feeling did you want to give?",
          ),
        }),
        h("li", {
          text: L(
            "대비 경고를 고쳤다면, 고치기 전과 후는 어떻게 달라 보였나요?",
            "If you fixed a contrast warning, how did it look before and after?",
          ),
        }),
        h("li", {
          text: L(
            "간판·메뉴판·포스터 중 손님이 가장 먼저 보게 되는 것은 무엇일까요?",
            "Which would customers notice first: the sign, menu, or poster?",
          ),
        }),
        h("li", {
          text: L(
            "이 이름이 이미 다른 가게에서 쓰이고 있다면 어떻게 해야 할까요?",
            "What should we do if another shop is already using this name?",
          ),
        }),
      ),
    ),
    helpSection(
      L("평가 관찰 포인트 (점수 없음)", "Observation points (no scores)"),
      h(
        "ul",
        { class: "help-list" },
        h("li", {
          text: L(
            "키워드와 분위기가 이름·슬로건에 반영되었는가?",
            "Do the keywords and vibe show in the name and slogan?",
          ),
        }),
        h("li", {
          text: L(
            "팔레트·폰트·심볼 선택을 자기 말로 설명하는가?",
            "Can they explain their palette, font, and symbol choices in their own words?",
          ),
        }),
        h("li", {
          text: L(
            "대비 경고를 확인하고 읽기 쉬운 방향으로 고쳤는가?",
            "Did they check contrast warnings and fix them for better readability?",
          ),
        }),
        h("li", {
          text: L(
            "이름을 정할 때 상표·상호 중복 확인의 필요성을 이해하고 실천하려 했는가?",
            "Do they understand and try to check trademarks and business-name duplicates when choosing a name?",
          ),
        }),
        h("li", {
          text: L(
            "모둠원의 의견을 듣고 이유를 들어 조율했는가?",
            "Did they listen to group members and negotiate with reasons?",
          ),
        }),
      ),
    ),
    helpSection(
      L("상표 검색 체크리스트", "Trademark Search Checklist"),
      h("p", {
        text: L(
          "이름을 실제로 쓰기 전에 확인할 6가지를 적은 A4 한 장짜리 카드예요. 모둠별로 나눠 주거나 과제로 낼 수 있어요.",
          "A one-page A4 card listing 6 things to check before using a name for real. Hand it out to each group or assign it as homework.",
        ),
      }),
      h(
        "div",
        { class: "callout callout--warn" },
        h("p", {
          text: L(
            "이 앱은 이름 후보가 유명 상표·캐릭터·비속어 등에 걸리지 않는지 일부만 자동으로 거릅니다. 모든 상표를 확인하지 않으며, 실제 상표 검색은 공식 검색 사이트(특허청 키프리스 등)에서 직접 확인해야 합니다. 이 활동은 법률 자문이 아니에요.",
            "This app only automatically filters some name ideas that resemble famous trademarks, characters, or profanity. It does not check every trademark; check official search sites (such as KIPRIS) yourself before using a name. This activity is not legal advice.",
          ),
        }),
      ),
      h(
        "div",
        { class: "modal__inline-actions" },
        h("button", {
          type: "button",
          class: "btn btn--primary btn--sm",
          text: L("상표 검색 체크리스트 인쇄 (A4)", "Print trademark search checklist (A4)"),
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
      L("수업 운영 팁", "Classroom tips"),
      h(
        "ul",
        { class: "help-list" },
        h("li", {
          text: L(
            "같은 키워드로 분위기만 바꿔 4개 모둠이 간판을 만들면 색·글자·이름이 주는 느낌을 비교하기 좋아요. 홈의 ‘모둠 비교 보드’로 2~4개 브랜드를 나란히 놓고 A4로 인쇄할 수 있어요.",
            "Have four groups make signs with the same keywords but different vibes to compare how colors, lettering, and names feel. Use ‘Group Comparison Board’ on the home page to line up 2–4 brands and print them on A4.",
          ),
        }),
        h("li", {
          text: L(
            "포스터에는 프로그램(시간표)과 QR 링크를, 명함에는 연락처 두 줄을 넣을 수 있어요. 브랜드 기획서에 선택 이유를 적으면 기획서 워크시트로 인쇄돼요.",
            "Posters can include a schedule and QR link, and business cards can include two contact lines. Write your reasons in the Brand plan section to print them on the plan worksheet.",
          ),
        }),
        h("li", {
          text: L(
            "인터넷이 불안한 교실에서는 설정의 ‘오프라인용 글꼴 미리 받기’를 먼저 눌러 두면 오프라인에서도 모든 글꼴을 바꿔 쓸 수 있어요.",
            "In classrooms with unreliable internet, press ‘Download fonts for offline use’ in Settings first so you can switch between all fonts offline.",
          ),
        }),
        h("li", {
          text: L(
            "브랜드는 이 기기 브라우저에만 저장돼요. 공용 기기에서는 홈 아래 ‘전체 삭제’로 정리하세요.",
            "Brands are saved only in this device's browser. On shared devices, clean up with ‘Delete all’ at the bottom of the home page.",
          ),
        }),
        h("li", {
          text: L(
            "인쇄 창에서 ‘PDF로 저장’을 고르면 파일로 남길 수 있어요.",
            "Choose ‘Save as PDF’ in the print dialog to keep a file.",
          ),
        }),
      ),
    ),
  );
  openModal({
    title: L("교사 수업 가이드", "Teacher Guide"),
    size: "lg",
    content,
    buttons: [{ label: L("닫기", "Close"), variant: "primary" }],
  });
}

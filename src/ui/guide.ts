import { L } from "../i18n/lang";
import { h } from "./dom";
import { openModal } from "./modal";
import { openLicensesDialog } from "./licenses";

function section(title: string, ...children: Array<Node | string>): HTMLElement {
  return h("section", { class: "help-section" }, h("h3", { text: title }), ...children);
}

function paragraph(text: string): HTMLElement {
  return h("p", { text });
}

function bulletList(items: string[]): HTMLElement {
  return h(
    "ul",
    { class: "help-list" },
    items.map((item) => h("li", { text: item })),
  );
}

/** 도움말 대화상자 */
export function openHelpDialog(): void {
  const content = h(
    "div",
    { class: "help" },
    section(
      L("브랜드 간판 연구소는?", "What is Tiny Brand Lab?"),
      paragraph(
        L(
          "학급 가게, 축제 부스, 동아리 전시회 같은 곳에 쓸 이름·색·글자·심볼을 학생이 직접 정하고 간판·로고·메뉴판·포스터·브랜드 가이드 카드로 완성하는 도구예요. 서버나 AI 없이 브라우저 안에서만 동작해요.",
          "A tool where students choose a name, colors, lettering, and symbol for a class shop, festival booth, or club exhibition, then bring them to life as a sign, logo, menu, poster, and brand guide card. It runs entirely in the browser, with no server or AI.",
        ),
      ),
    ),
    section(
      L("30분 사용 순서", "30-minute walkthrough"),
      h(
        "ol",
        { class: "help-list help-list--numbered" },
        h("li", {
          text: L(
            "업종/용도, 키워드 2개, 분위기를 고르고 ‘이름 후보 만들기’를 누르세요.",
            "Choose a category/use, two keywords, and a vibe, then press ‘Generate name ideas’.",
          ),
        }),
        h("li", {
          text: L(
            "이름 후보 5개 중 마음에 드는 것을 고르거나 ‘직접 정하기’로 정하세요. ‘다른 느낌 보기’로 다른 후보도 볼 수 있어요.",
            "Pick one of the 5 name ideas, or choose ‘Name it myself’. Press ‘Another vibe’ to see more ideas.",
          ),
        }),
        h("li", {
          text: L(
            "브랜드 키트에서 슬로건·팔레트·폰트·심볼·배치를 바꾸면 미리보기가 바로 바뀌어요.",
            "In the brand kit, change the slogan, palette, font, symbol, or layout and the preview updates instantly.",
          ),
        }),
        h("li", {
          text: L(
            "대비 경고가 뜨면 ‘고치기’로 글자색을 읽기 쉽게 바꿔 보세요.",
            "If a contrast warning appears, press ‘Fix’ to make the text color easier to read.",
          ),
        }),
        h("li", {
          text: L(
            "템플릿 탭에서 간판·로고 카드·명함·메뉴판·포스터·SNS 스토리·현수막·브랜드 가이드를 확인하고 PNG 저장이나 A4 인쇄(PDF로 저장)로 마무리하세요.",
            "Check the Sign, Logo Card, Business Card, Menu, Poster, SNS Story, Banner, and Brand Guide tabs, then finish with Save PNG or A4 print (Save as PDF).",
          ),
        }),
      ),
    ),
    section(
      L("이름을 쓸 때 꼭 확인하세요", "Before you use a name"),
      h(
        "div",
        { class: "callout callout--warn" },
        h("p", {
          text: L(
            "이름 후보는 아이디어용이에요. 실제로 쓰기 전에 공식 상표 검색(특허청 키프리스 등)과 상호·도메인 중복을 꼭 확인하세요.",
            "Name ideas are just a starting point. Before using one for real, always check official trademark searches (e.g. KIPRIS) and whether the business name or domain is already taken.",
          ),
        }),
        h("p", {
          text: L(
            "유명 브랜드·캐릭터를 닮은 이름이나 로고는 모방이 되어 문제가 될 수 있어요. 앱은 유명 상표·캐릭터·비속어 등을 자동으로 거르지만, 모든 상표를 확인하지는 않아요.",
            "Names or logos that resemble famous brands or characters can count as imitation and cause problems. The app automatically filters many famous trademarks, characters, and profanity, but it does not check every trademark.",
          ),
        }),
      ),
    ),
    section(
      L("저장과 개인정보", "Saving and privacy"),
      bulletList([
        L(
          "브랜드는 이 기기의 브라우저 저장소에만 최대 10개까지 저장돼요. 계정·이름·학교·연락처는 받지 않아요.",
          "Brands are saved only in this device's browser storage, up to 10. We don't collect accounts, names, schools, or contact details.",
        ),
        L(
          "인터넷이 없어도 동작해요(한 번 방문해 사용한 뒤에는 오프라인에서도 열려요).",
          "It works without internet (after visiting once, it opens offline too).",
        ),
        L(
          "브라우저의 인터넷 기록·사이트 데이터를 지우면 저장한 브랜드도 사라져요. 공용 기기에서는 홈 아래 ‘전체 삭제’를 써 주세요.",
          "Clearing your browser history or site data also erases your saved brands. On shared devices, use ‘Delete all’ at the bottom of the home page.",
        ),
      ]),
    ),
    section(
      L("저장 규격", "Export sizes"),
      bulletList([
        L(
          "간판 PNG: 2400×800 · 현수막 PNG: 3200×800 (기본의 2배)",
          "Sign PNG: 2400×800 · Banner PNG: 3200×800 (2× default)",
        ),
        L(
          "로고 카드 PNG: 1080×1080 또는 2048×2048, 배경 투명(알파) 선택 가능",
          "Logo card PNG: 1080×1080 or 2048×2048, with optional transparent background (alpha)",
        ),
        L(
          "메뉴판·포스터·브랜드 가이드 카드: A4 세로 1장 인쇄. 인쇄 창에서 ‘PDF로 저장’을 고르면 PDF 파일이 돼요.",
          "Menu, Poster, Brand Guide card: printed on one A4 portrait page. Choose ‘Save as PDF’ in the print dialog to get a PDF file.",
        ),
        L(
          "메뉴판·포스터 PNG: 1240×1754 · 명함 PNG: 1800×1080 · SNS 스토리 PNG: 1080×1920 (9:16)",
          "Menu/Poster PNG: 1240×1754 · Business Card PNG: 1800×1080 · SNS Story PNG: 1080×1920 (9:16)",
        ),
        L(
          "명함 인쇄: A4 세로 1장에 명함 8장(90×54mm) 배열",
          "Business card print: 8 cards (90×54mm) per A4 portrait page",
        ),
      ]),
    ),
    section(
      L("라이선스", "Licenses"),
      paragraph(
        L(
          "폰트 6종(고운돋움, 주아, 검은고딕, 나눔명조, 고운바탕, 도현)은 OFL(Open Font License)로 자유롭게 쓸 수 있어요. 아이콘 48종·패턴·팔레트 24종은 이 앱을 위해 직접 만들었어요.",
          "All 6 fonts (Gowun Dodum, Jua, Black Han Sans, Nanum Myeongjo, Gowun Batang, Do Hyeon) are free to use under the OFL (Open Font License). The 48 icons, patterns, and 24 palettes were made for this app.",
        ),
      ),
      h("div", { class: "modal__inline-actions" }, h("button", {
        type: "button",
        class: "btn btn--ghost btn--sm",
        text: L("라이선스 전문 보기", "View full licenses"),
        on: { click: () => openLicensesDialog() },
      })),
    ),
    section(
      L("자주 묻는 질문", "FAQ"),
      bulletList([
        L(
          "대비 경고가 떠요: ‘고치기’를 누르면 읽기 좋은 글자색으로 바꿔 줘요. ‘보기 방식’에서 흑백·색각 필터로도 확인할 수 있어요.",
          "A contrast warning appears: press ‘Fix’ to switch to an easier-to-read text color. You can also check with grayscale and color-vision filters under ‘View as’.",
        ),
        L(
          "메뉴판 인쇄가 안 돼요: 메뉴를 3개 이상 넣고 이름과 가격(숫자 또는 ‘문의’)을 채워 주세요.",
          "The menu won't print: add at least 3 menu items and fill in each name and price (a number or ‘Ask’).",
        ),
        L(
          "실수로 바꿨어요: 편집 화면 위쪽의 ‘되돌리기’(Ctrl/⌘+Z)와 ‘다시 실행’을 쓰거나, 텍스트 입력 칸에서는 Ctrl/⌘+Z로 되돌려요.",
          "I changed something by mistake: use ‘Undo’ (Ctrl/⌘+Z) and ‘Redo’ at the top of the editor, or press Ctrl/⌘+Z inside a text field.",
        ),
        L(
          "브랜드를 옮기고 싶어요: 홈 아래 ‘전체 내보내기’로 모든 브랜드를 백업하고 다른 기기에서 ‘전체 가져오기’로 불러와요. 브랜드 하나만 옮길 때는 편집 화면의 ‘JSON 내보내기’를 써요.",
          "I want to move my brands: use ‘Export all’ at the bottom of the home page to back up every brand, then ‘Import all’ on another device. To move just one brand, use ‘Export JSON’ in the editor.",
        ),
        L(
          "오프라인에서 다른 글꼴을 쓰고 싶어요: 설정의 ‘오프라인용 글꼴 미리 받기’를 한 번 눌러 두세요.",
          "I want to use other fonts offline: press ‘Download fonts for offline use’ once in Settings.",
        ),
        L(
          "저장이 안 된다는 배너가 떠요: 브랜드가 10개면 ‘전체 내보내기’로 백업한 뒤 필요 없는 브랜드를 지워 주세요. 저장 공간이 가득 찼거나 사생활 보호 모드일 수도 있어요.",
          "A banner says saving failed: if you have 10 brands, back them up with ‘Export all’ and delete the ones you don't need. Your storage may be full, or you may be in private browsing mode.",
        ),
      ]),
    ),
  );

  openModal({
    title: L("도움말", "Help"),
    content,
    size: "lg",
    buttons: [{ label: L("닫기", "Close"), variant: "primary" }],
  });
}

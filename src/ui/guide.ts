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
      "브랜드 간판 연구소는?",
      paragraph(
        "학급 가게, 축제 부스, 동아리 전시회 같은 곳에 쓸 이름·색·글자·심볼을 학생이 직접 정하고 간판·로고·메뉴판·포스터·브랜드 가이드 카드로 완성하는 도구예요. 서버나 AI 없이 브라우저 안에서만 동작해요.",
      ),
    ),
    section(
      "30분 사용 순서",
      h(
        "ol",
        { class: "help-list help-list--numbered" },
        h("li", { text: "업종/용도, 키워드 2개, 분위기를 고르고 ‘이름 후보 만들기’를 누르세요." }),
        h("li", { text: "이름 후보 5개 중 마음에 드는 것을 고르거나 ‘직접 정하기’로 정하세요. ‘다른 느낌 보기’로 다른 후보도 볼 수 있어요." }),
        h("li", { text: "브랜드 키트에서 슬로건·팔레트·폰트·심볼·배치를 바꾸면 미리보기가 바로 바뀌어요." }),
        h("li", { text: "대비 경고가 뜨면 ‘고치기’로 글자색을 읽기 쉽게 바꿔 보세요." }),
        h("li", { text: "템플릿 탭에서 간판·로고 카드·메뉴판·포스터·브랜드 가이드를 확인하고 PNG 저장이나 A4 인쇄(PDF로 저장)로 마무리하세요." }),
      ),
    ),
    section(
      "이름을 쓸 때 꼭 확인하세요",
      h(
        "div",
        { class: "callout callout--warn" },
        h("p", {
          text: "이름 후보는 아이디어용이에요. 실제로 쓰기 전에 공식 상표 검색(특허청 키프리스 등)과 상호·도메인 중복을 꼭 확인하세요.",
        }),
        h("p", {
          text: "유명 브랜드·캐릭터를 닮은 이름이나 로고는 모방이 되어 문제가 될 수 있어요. 앱은 유명 상표·캐릭터·비속어 등을 자동으로 거르지만, 모든 상표를 확인하지는 않아요.",
        }),
      ),
    ),
    section(
      "저장과 개인정보",
      bulletList([
        "브랜드는 이 기기의 브라우저 저장소에만 최대 10개까지 저장돼요. 계정·이름·학교·연락처는 받지 않아요.",
        "인터넷이 없어도 동작해요(한 번 방문해 사용한 뒤에는 오프라인에서도 열려요).",
        "브라우저의 인터넷 기록·사이트 데이터를 지우면 저장한 브랜드도 사라져요. 공용 기기에서는 홈 아래 ‘전체 삭제’를 써 주세요.",
      ]),
    ),
    section(
      "저장 규격",
      bulletList([
        "간판 PNG: 2400×800 (기본 1200×400의 2배)",
        "로고 카드 PNG: 1080×1080 또는 2048×2048, 배경 투명(알파) 선택 가능",
        "메뉴판·포스터·브랜드 가이드 카드: A4 세로 1장 인쇄. 인쇄 창에서 ‘PDF로 저장’을 고르면 PDF 파일이 돼요.",
        "메뉴판·포스터 PNG: 1240×1754 (선택)",
      ]),
    ),
    section(
      "라이선스",
      paragraph(
        "폰트 4종(고운돋움, 주아, 검은고딕, 나눔명조)은 OFL(Open Font License)로 자유롭게 쓸 수 있어요. 아이콘·패턴·팔레트는 이 앱을 위해 직접 만들었어요.",
      ),
      h("div", { class: "modal__inline-actions" }, h("button", {
        type: "button",
        class: "btn btn--ghost btn--sm",
        text: "라이선스 전문 보기",
        on: { click: () => openLicensesDialog() },
      })),
    ),
    section(
      "자주 묻는 질문",
      bulletList([
        "대비 경고가 떠요: ‘고치기’를 누르면 읽기 좋은 글자색으로 바꿔 줘요. 경고를 끄고 그대로 저장할 수도 있어요.",
        "메뉴판 인쇄가 안 돼요: 메뉴를 3개 이상 넣고 이름과 가격(숫자 또는 ‘문의’)을 채워 주세요.",
        "저장이 안 된다는 배너가 떠요: 브라우저 저장 공간이 가득 찼거나 사생활 보호 모드일 수 있어요. 필요 없는 브랜드를 지워 보세요.",
      ]),
    ),
  );

  openModal({
    title: "도움말",
    content,
    size: "lg",
    buttons: [{ label: "닫기", variant: "primary" }],
  });
}

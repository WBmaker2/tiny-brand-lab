# 브랜드 간판 연구소 (Tiny Brand Lab) 구현 계획

| 항목 | 내용 |
| --- | --- |
| 문서 버전 | 1.0 |
| 작성일 | 2026-12-30 |
| 기준 문서 | `docs/design/tiny-brand-lab.md` (v0.1, 2026-12-30) |
| 출시 범위 | Phase 1~3 (MVP) · Phase 4는 선택 확장 |
| 예상 공수 | Phase 1~3 약 3.5~4일, Phase 4 약 1~1.5일 |
| 기술 스택 | Vite + TypeScript(Vanilla) + DOM/SVG, `html-to-image`, OFL woff2 4종, localStorage, PWA |

> **진행 현황 (2026-12-31)**: Phase 1~3 완료·배포됨 — https://wbmaker2.github.io/tiny-brand-lab/ . Phase 4 중 P4-01(JSON)·P4-04(후보 비교 카드)·P4-05(교사 가이드·상표 체크리스트) 완료. P4-02(추가 템플릿)·P4-03(콘텐츠 확장)·P4-06(다국어)은 후속 선택 과제로 남김. 실제 iOS/Android 기기 확인(P3-05)은 미완.

---

## 1. 구현 전략

### 1.1 범위와 Phase 매핑

설계 문서 §3.1은 "MVP(Phase 1 — 이름·브랜드 키트)"로, §10 마일스톤은 Phase 1~3으로 나누어 적고 있어 Phase 번호가 서로 다르다. 이 계획은 **§10 마일스톤의 Phase 번호를 실행 단위**로 삼는다.

| 실행 Phase | 설계 §10 마일스톤 | 포함 기능 (설계 §3 기준) | 출시 포함 |
| --- | --- | --- | --- |
| Phase 1 (1.5일) | 내장 데이터·이름 생성·홈/설정/후보 화면 | 태그 40·이름 은행·팔레트 12·폰트 4·아이콘 24·슬로건, 검증 스크립트, 이름 생성·직접 입력 검증, 홈·브랜드 설정·이름 후보 5개, 프로젝트 저장 기초 | ✅ |
| Phase 2 (1~1.5일) | 브랜드 키트 편집·템플릿 5종·대비 점검 | 슬로건·팔레트·폰트·심볼·배지·배치 편집, 대비 경고·고치기, 간판·로고 카드·메뉴판·포스터·가이드 미리보기, 메뉴·포스터 입력 | ✅ |
| Phase 3 (1일) | 내보내기·저장 마무리·PWA·QA·배포 | 간판·로고 PNG, 메뉴판·포스터·가이드 A4 인쇄, 프로젝트 10개 상한·복제·삭제·전체 초기화, PWA·폰트 캐시, 접근성·모바일·오프라인 QA, GitHub Pages 배포 | ✅ |
| Phase 4 (1~1.5일) | 프로젝트 JSON·템플릿 확장·교사 자료·다국어 | JSON 내보내기/가져오기, 템플릿 5종 추가, 아이콘 48·팔레트 24·폰트 6, 후보 비교 카드 인쇄, 교사 수업 가이드, 다국어 UI | 선택 |

- **출시(MVP) 범위** = Phase 1~3. Phase 1~3이 끝나면 설계 §3.1 전체와 §3.2의 템플릿 5종·PNG(간판·로고)·A4 인쇄가 동작한다.
- **만들지 않는 것**은 설계 §2 비목표를 그대로 따른다(AI 생성, 외부 이미지, 유명 브랜드 모방, 자유 드로잉, 계정·클라우드, 상업 인쇄용 CMYK).

### 1.2 진행 원칙

1. **데이터 → 순수 함수 → 렌더 → 화면 → 내보내기 순서**로 쌓는다. 각 단계는 앞 단계의 테스트가 통과해야 다음으로 넘어간다.
2. **모든 사용자 입력은 텍스트로만 다룬다.** 화면·템플릿·내보내기는 `textContent`와 SVG `<text>`만 사용하고, `innerHTML`에는 내장 데이터(아이콘 경로 등)만 넣는다.
3. **미리보기·PNG·인쇄는 같은 렌더러를 쓴다.** 템플릿 함수(`render/sign-template.ts` 등)가 DOM 노드를 만들고, 편집 화면 미리보기·오프스크린 PNG·인쇄 전용 영역이 같은 함수를 호출한다. 화면과 출력물이 달라지지 않게 한다.
4. **결정적 결과.** 이름·추천·배치는 시드 RNG로만 정하고 `Date.now()`·`Math.random()`을 쓰지 않는다(파일명의 날짜, `createdAt`/`updatedAt` 제외).
5. **의존성 최소화.** 런타임 의존성은 `html-to-image` 하나만 둔다. PWA·테스트 도구는 개발 의존성으로만 추가한다.
6. **외부 요청 0건.** 폰트·아이콘·데이터는 모두 저장소에 포함하고 CDN·외부 API를 쓰지 않는다.
7. **설계 문서와 함께 움직인다.** §2의 결정 사항은 해당 Phase 작업과 같은 커밋에서 설계 문서에도 반영한다.

### 1.3 일정 요약

| 구간 | Phase | 누적 공수 | 체크포인트 |
| --- | --- | --- | --- |
| 1일차 | Phase 1 | 1.5일 | 콘텐츠 검증 스크립트·이름 생성 테스트 통과, 홈→설정→후보→저장 동작 |
| 2일차 | Phase 2 | 2.5~3일 | 템플릿 5종 실시간 미리보기, 대비 경고·고치기 동작 |
| 3~4일차 | Phase 3 | 3.5~4일 | 내보내기·PWA·오프라인·접근성 QA 통과, 배포 URL 공개 |
| 이후 (선택) | Phase 4 | +1~1.5일 | JSON 이동, 추가 템플릿, 교사 수업 가이드 |

> 공수는 설계 §10의 추정을 그대로 따랐다. 콘텐츠 제작(아이콘 24종·팔레트 12종·단어 은행 검수·폰트 라이선스 정리)이 Phase 1의 관건이며, 폰트 서브셋이 필요해지면 Phase 1이 0.5일 늘어날 수 있다.

---

## 2. 구현 전 확정할 사항 (결정 목록)

설계 문서에서 서로 다르게 적혔거나 실행 시 갈릴 수 있는 지점이다. 권장 결정을 기본값으로 두고 구현하며, 표의 "반영" 열에 적은 설계 문서 위치를 같은 커밋에서 고친다.

| ID | 쟁점 | 권장 결정 | 반영 |
| --- | --- | --- | --- |
| D1 | Phase 명칭 불일치(§3.1 "MVP=Phase 1" vs §10 Phase 1~3) | 출시 범위는 §10 기준 Phase 1~3. 이 계획의 Phase 번호를 따른다 | 이 문서 §1.1 |
| D2 | 이름 생성 패턴 4·5 불일치(타입 유니온 `kw1+mod` vs 본문 "첫 음절+접미사/키워드1+수식어" vs §5.2 예시 "팝콘구름·한입구름") | 기본 패턴 5종을 `kw1+suffix`, `mod+kw2`, `kw1+kw2`, `kw2+kw1`, `mod+kw1`로 확정(§5.2 예시와 일치). `kw1+mod`("구름작은")는 폐기하고, `mod+kw1+suffix`("한입구름팝")는 12자 이하일 때 대체 패턴으로만 사용 | 설계 §4.2 타입·설명 |
| D3 | 한글 폰트 서브셋 범위(자유 입력 한글을 표시해야 함) | 완성 woff2 4종(제목·본문 모두 400 단일 웨이트)을 편집 화면 진입 시 지연 로드. 용량을 실측해 1종이 1.5MB를 넘거나 3G 첫 렌더가 1.5초를 넘을 때만 KS X 1001(2,350자)+ASCII 서브셋을 검토(드문 글자 폴백·PNG/인쇄 폰트 불일치를 먼저 확인) | 설계 §3.3·§4.3에 실측표 추가 |
| D4 | CSP `connect-src 'none'`과 `html-to-image`의 폰트 fetch 충돌 | `connect-src 'self'`로 완화한다(외부 요청 0은 그대로). 빌드된 앱에서 CSP 위반 0건을 E2E로 확인하고, 나중에 `fontEmbedCSS` 사전 주입으로 `'none'` 복귀를 검토 | 설계 §7.5 |
| D5 | PWA 구현 방식 | `vite-plugin-pwa`(generateSW, `autoUpdate`). 앱 셸·데이터는 precache, 폰트는 첫 사용 시 런타임 CacheFirst. CSP `<meta>`는 빌드 시에만 주입(개발 서버 HMR 보호) | 설계 §7.1·§7.2 |
| D6 | 로고 카드 PNG 해상도 옵션 | 로고 노드는 1080×1080 고정. `1080`(pixelRatio 1) / `2048`(pixelRatio 2048/1080) 선택. 간판은 1200×400 노드 × pixelRatio 2 = 2400×800 | 명확화(변경 없음) |
| D7 | 새 브랜드 초안을 언제 저장할지 | 설정·이름 후보 단계는 프로젝트로 저장하지 않고 `sessionStorage`의 `tiny-brand-lab:v1:draft`에만 둔다. 이름을 확정할 때 프로젝트를 만들고 `#/kit/:id`로 이동. 10개 상한은 확정 저장할 때만 적용 | 설계 §6.2 저장 표에 `draft` 키 추가 |
| D8 | 프로젝트가 10개일 때 새 브랜드 저장 | `updatedAt`이 가장 오래된 브랜드의 삭제를 확인받아 삭제되면 저장, 취소하면 저장하지 않고 편집 화면 유지 | 설계 §7.4 문구 확정 |
| D9 | 메뉴 개수·가격 표기 | 저장은 0~8개, 9번째 추가는 막는다. 메뉴판에 3개 미만이면 미리보기에 안내를 띄우고 메뉴판 PNG·인쇄를 비활성화(이유 문장 표시). 가격은 숫자(콤마 허용) 또는 `문의`만 저장하고, 숫자는 표시할 때 `원`을 붙인다 | 설계 §4.4·§6.1 주석 보강 |
| D10 | 포스터 필수 필드 범위 | 행사 제목만 필수. 날짜·시간·장소·한 줄 소개는 비면 해당 줄을 숨기고 인쇄 가능(인쇄 전 비어 있는 항목을 문장으로 안내) | 설계 §4.4 표·§9.1 테스트 문구 |
| D11 | `contrastAcknowledged` 초기화·경고 끄기 | 팔레트나 text/background 색이 바뀌면 `contrastAcknowledged=false`로 초기화. 설정의 `contrastWarnings`를 끄면 경고 배너와 내보내기 확인 모달을 생략 | 설계 §4.5·§6.1 명확화 |
| D12 | 업데이트 내역 버튼(전역 규칙) | 홈 하단에 `업데이트 내역` 버튼과 모달을 둔다. `docs/UPDATELOG.md`를 빌드 시 `?raw`로 읽어 날짜별로 표시. `public/icons/`는 PWA 앱 아이콘 전용, 브랜드 심볼 24종은 `src/data/icons.ts`의 인라인 SVG로 구분 | 설계 §5.1·§7.2 |

---

## 3. 아키텍처 실행 설계

### 3.1 모듈 의존 방향

```
src/data/*      (정적 데이터, 의존 없음)
   │
   ▼
src/domain/*    (순수 함수: 이름·대비·팔레트·슬로건·브랜드·템플릿 메타)
   │
   ├──────────────▶ src/render/*   (BrandProject → DOM 노드, fit-text)
   │                     │
   ▼                     ▼
src/app/store.ts ◀── src/ui/*      (화면 조각, 이벤트 → store 갱신)
   │                     │
   ▼                     ▼
src/storage/local.ts   src/export/* (PNG·인쇄·JSON)
   │
   ▼
src/app/router.ts ─▶ src/main.ts
```

- `domain`과 `data`는 DOM을 모른다. 그래서 단위 테스트가 빠르고 결정적이다.
- `render`는 DOM 노드 생성만 담당하고 store를 모른다. 인자로 `BrandProject`와 렌더 옵션을 받는다.
- `ui` 각 화면은 `mount(root, ctx) → cleanup` 형태로 만들고, store 변경을 구독하다가 화면이 바뀌면 구독을 해제한다.
- 템플릿 렌더는 외부 `<use href>` 참조 없이 **자기완결 인라인 `<svg>`**로 심볼을 그린다. `html-to-image`가 DOM을 복제해도 아이콘이 빠지지 않게 하기 위해서다.

### 3.2 상태·저장·라우팅

- **라우트(해시)**: `#/home`, `#/setup`, `#/names`, `#/kit/:id`. 해시 라우터라 GitHub Pages에서 404 폴백 설정이 필요 없다.
- **초안(D7)**: `#/setup`·`#/names`는 `store.draft`(메모리 + `sessionStorage` 미러)를 사용한다. 이름 확정 시 `createProject()`로 프로젝트를 만들어 저장하고 `#/kit/:id`로 이동한다.
- **스토어**: `{ projects, currentId, settings, draft, saveState: "idle" | "pending" | "saved" | "error" }`. 변경 후 500ms 디바운스로 저장하고, `pagehide`·`visibilitychange(hidden)`에서 즉시 flush한다. 저장 실패(용량 초과 등) 시 `saveState="error"`로 배너를 띄우고 메모리 상태는 유지한다.
- **저장 키**: `tiny-brand-lab:v1:projects`, `tiny-brand-lab:v1:currentId`, `tiny-brand-lab:v1:settings`, `tiny-brand-lab:v1:draft`. 읽을 때 JSON 파싱 실패·스키마 불일치 항목은 기본값으로 대체하고 손상된 항목은 조용히 버리지 않고 한 번 안내한다.
- **설정**: `Settings = { fontSize: "md" | "lg"; reducedMotion: boolean; contrastWarnings: boolean }`. `reducedMotion`은 OS의 `prefers-reduced-motion`과 OR로 동작한다.
- **자동 저장 표시**: 헤더에 `저장 중…` / `저장됨 ✓` / `저장 실패` 텍스트와 아이콘(`aria-live="polite"`).

### 3.3 렌더링·텍스트 맞춤

| 템플릿 | 노드 크기(px) | PNG 배율 | 비고 |
| --- | --- | --- | --- |
| 간판 | 1200×400 | ×2 → 2400×800 | 패턴 3종, 정렬 변형 2종 |
| 로고 카드 | 1080×1080 | ×1 → 1080, ×1.896 → 2048 | 배경 있음/투명(알파) |
| 메뉴판 | 794×1123 (A4 @96dpi) | ×1.562 → 1240×1754 (선택) | 메뉴 3~8개 |
| 포스터 | 794×1123 | ×1.562 (선택) | 제목·소개·날짜·시간·장소 |
| 가이드 카드 | 794×1123 | — | 인쇄 전용 |

- **미리보기**: 템플릿 노드를 스케일 컨테이너(`transform: scale()`, `aspect-ratio` 박스)에 넣어 어떤 폭에서도 비율을 유지한다. 스케일 값은 컨테이너 폭을 `ResizeObserver`로 관찰해 정한다.
- **`fitText`**: 글자 폭 측정 함수를 주입받는다(`measure?: (text: string, fontSize: number) => number`, 기본값은 Canvas `measureText`). 단위 테스트는 가짜 측정 함수로 결정적으로 검사한다. 결과에 `overflow: boolean`(최소 크기로도 줄 수를 넘김)을 포함해 UI가 "이름을 조금 짧게 해 주세요"처럼 입력을 줄이도록 안내한다.
- **A4 인쇄**: `print.css`에서 `@page { size: A4 portrait; margin: 0 }`과 mm 단위 래퍼를 쓰고, 794×1123px 노드를 `210mm×297mm`에 맞춘다. 섹션마다 `break-inside: avoid`.
- **패턴**: `solid` / `dots` / `stripes`를 CSS `background-image`의 `radial-gradient`·`repeating-linear-gradient`로 만든다. 색은 팔레트 토큰에 투명도를 섞은 `rgba()`로 계산해 `oklch()`·`color-mix()` 같은 최신 색 함수는 쓰지 않는다(`html-to-image`·구형 Safari 호환).
- **가격 표시**: `D9` 규칙에 따라 숫자는 `toLocaleString("ko-KR") + "원"`, `문의`는 그대로 표시한다.

### 3.4 내보내기 파이프라인

- **PNG**: `await loadFontsFor(project)` → 오프스크린 고정 컨테이너에 템플릿 렌더 → `html-to-image` `toPng(node, { pixelRatio, backgroundColor: transparent ? undefined : palette.background, cacheBust: false })` → `blob` → `<a download>` 클릭 → 컨테이너 정리. 버튼은 생성 중 비활성화하고 `aria-busy`를 표시한다. 실패 시 "이미지를 만들지 못했어요. 다시 시도하거나 인쇄로 저장해 주세요." 문장을 띄운다.
- **파일명**: `tiny-brand_{sign|logo|menu|poster|guide}_{YYYYMMDD}.png`. 같은 날 같은 템플릿을 다시 저장하면 브라우저가 자동으로 번호를 붙이게 둔다.
- **내보내기 전 확인**: 대비 미달·`contrastAcknowledged=false`이면 확인 모달을 한 번 띄운다(무시 가능). 메뉴 3개 미만이면 메뉴판 내보내기를 막고 이유를 안내한다. 포스터는 빈 항목을 문장으로 알려 준다.
- **인쇄**: 인쇄 전용 루트(`#print-root`)에 활성 템플릿을 렌더 → `document.body.dataset.printing = template` → `window.print()` → `afterprint`에서 루트 비우기·`dataset` 제거. `@media print`에서 앱 UI(`#app`)를 숨긴다.
- **JSON(Phase 4)**: 1MB 이하, `format`·`version`·필드 타입·문자열 길이·hex·아이콘/폰트 ID·메뉴 개수를 검증한 뒤에만 반영한다.

### 3.5 PWA·CSP·배포

- **매니페스트**: 이름 `브랜드 간판 연구소`, `display: standalone`, 상대 경로 `start_url`/`scope`, 아이콘 192·512·maskable·apple-touch-icon을 `public/icons/`에 둔다.
- **서비스 워커(D5)**: 빌드 산출물(HTML·JS·CSS·manifest·앱 아이콘)을 버전 해시와 함께 precache, `/fonts/*.woff2`는 런타임 CacheFirst. 첫 방문 직후 오프라인에서도 앱 셸은 열리고, 편집 화면을 한 번 연 뒤에는 폰트까지 오프라인에서 쓴다.
- **CSP**: 빌드 시 `index.html`에 `<meta http-equiv="Content-Security-Policy">`를 주입한다. 값은 `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'`(D4). `preview`에서 위반 0건과 외부 요청 0건을 확인한다.
- **GitHub Pages**: `vite.config.ts`의 `base`를 저장소 이름에 맞춘다(예: `/tiny-brand-lab/`). 해시 라우터라 추가 폴백이 필요 없다. 배포 전 `npm run check && npm run test:e2e`를 통과해야 한다.

### 3.6 설계 파일 구조에 추가·보강할 파일

| 파일 | 역할 |
| --- | --- |
| `src/app/draft.ts` | 설정·이름 후보 단계 초안(메모리 + `sessionStorage`) 관리 (D7) |
| `src/domain/recommend.ts` 또는 `palette.ts`·`slogans.ts` 안 | 업종·분위기별 추천 팔레트 3개, 슬로건 제안 3개, 추천 태그 정렬 |
| `src/domain/templates.ts` (보강) | 템플릿 레지스트리(메타·필수 필드·내보내기 가능 조건). Phase 4 추가 템플릿이 여기에 등록됨 |
| `src/ui/modal.ts`, `src/ui/toast.ts` | 포커스 트랩·`Esc` 닫기·포커스 복귀를 공통 처리하는 대화상자와 스낵바 |
| `src/ui/update-history.ts`, `src/data/changelog.ts` | `docs/UPDATELOG.md?raw`를 날짜 섹션으로 파싱해 보여 주는 업데이트 내역 모달 (D12) |
| `src/styles/tokens.css` (또는 `main.css` 상단) | 앱 UI 색·간격·포커스 링·44px 터치·`btn-pulse` 정의 |
| `docs/LICENSES.md` | OFL 4종 전문·출처, `html-to-image` 등 오픈 소스 라이선스 목록 |
| `src/data/fonts.ts` (보강) | 페어별 제목/본문 패밀리·파일 경로·라이선스 메타·로딩 함수와 분리 |
| `public/icons/` (의미 고정) | PWA 앱 아이콘 전용. 브랜드 심볼 24종은 `src/data/icons.ts` |

---

## 4. Phase별 작업 계획

각 Phase는 **작업 목록 → 완료 기준(게이트)** 순서로 적었다. 완료 기준을 모두 통과해야 다음 Phase로 넘어간다.

### Phase 1 — 기반 데이터·이름 생성·홈/설정/후보 화면 (1.5일)

**목표**: 첫 방문 → 업종·키워드 2개·분위기 입력 → 이름 후보 5개 → 하나 선택 → 프로젝트 저장까지 동작한다.

- [x] **P1-01 프로젝트 스캐폴딩 (1h)** — Vite + TypeScript strict, `package.json` 스크립트(`dev`, `build`, `preview`, `typecheck`, `test`, `test:e2e`, `validate:content`, `check`), 폴더 골격, `index.html`, `styles/main.css` 기본 토큰(색·간격·포커스 링·44px 터치·`.btn-pulse`). 의존성: 런타임 `html-to-image`, 개발 `vite`·`typescript`·`vitest`·`@playwright/test`·`vite-plugin-pwa`.
- [x] **P1-02 팔레트·태그·슬로건 데이터 (1.5h)** — `tags.ts` 추천 태그 40개, `palettes.ts` 12종(이름·느낌 1줄·5색 hex, 1~2종은 의도적으로 4.5:1 미만), `slogans.ts` 슬로건 템플릿(이름·키워드·업종·분위기 규칙으로 3개 제안).
- [x] **P1-03 폰트 4종·라이선스 (1.5h)** — 공식 배포처에서 OFL woff2와 `OFL.txt` 확보, `public/fonts/<family>/`에 배치, `fonts.ts`에 페어 4종(제목/본문)과 라이선스 메타, `docs/LICENSES.md` 초안, 400 단일 웨이트 원칙, 용량 실측표 기록(D3 판단 근거), `loadFontPair(pair)`로 선택된 페어의 글꼴만 `document.fonts.load`로 불러오기.
- [x] **P1-04 심볼 24종 SVG (1.5h)** — `icons.ts`: viewBox `0 0 64 64`, `currentColor`, 단순 도형·선 조합 자체 제작, ID·한국어 이름·태그(음식/자연/학용/활동/생활). 유명 브랜드·캐릭터 로고와 닮지 않게 하고 `<image>`·`href`·외부 URL을 넣지 않는다.
- [x] **P1-05 이름 데이터·차단 목록·검증 스크립트 (1h)** — `naming.ts` 데이터: 분위기별 접미사·수식어(D2의 패턴 5종 + 대체 패턴), 수식어(작은·매일·한입·반달·초록·고요한·신나는·우리 등). 차단 목록(유명 상표·캐릭터·비속어·차별·정치 선동, UI 비노출). `scripts/validate-content.mjs`로 설계 §4.5 검증 항목 전부 + 아이콘 외부 참조 금지·금칙어 검사.
- [x] **P1-06 도메인 순수 함수 + 단위 테스트 (2h)** — `types.ts`, `contrast.ts`(상대 휘도·대비율·`suggestReadableText`), `palette.ts`(추천 3개·`paletteWarnings`), `naming.ts`(fnv1a + mulberry32, `generateNames`, `validateCustomName`, `isBlockedName`), `slogans.ts`, `brand.ts`(기본값·생성·정규화·복제). 테스트: `naming.test.ts`, `contrast.test.ts`, `brand.test.ts`.
- [x] **P1-07 스토어·저장·라우터·공통 UI (1.5h)** — `storage/local.ts`, `app/store.ts`(500ms 디바운스·flush·구독·10개 상한), `app/draft.ts`, `app/router.ts`, `ui/modal.ts`(`role="dialog" aria-modal="true"`, `Esc`, 포커스 트랩·복귀), `ui/toast.ts`.
- [x] **P1-08 홈 화면 (1h)** — `새 브랜드 만들기`, 저장한 브랜드 카드(로고 썸네일·이름·수정 시각, 최대 10개, 수정·복제·삭제), 최근 템플릿, 브랜드 가이드 카드 안내, 도움말·라이선스, 설정(글자 크기·모션·대비 경고), 업데이트 내역 버튼·모달(D12), 상표 안내 문구.
- [x] **P1-09 브랜드 설정·이름 후보 화면 (1.5h)** — 설정 폼(업종 라디오 5종, 추천 태그 40개 선택 + 직접 입력 2개 검증, 분위기 라디오 4종, `이름 후보 만들기`), 후보 목록(`aria-live="polite"`, 이름·느낌·이유·`선택`, `다른 느낌 보기` 변형 번호 표시, `직접 정하기` 검증·사유 안내, 상표 안내). 이름 확정 시 프로젝트 생성·저장 후 `#/kit/:id` 이동.
- [x] **P1-10 설계 문서 정합화** — D2·D7·D12를 설계 문서 해당 절에 반영.

**완료 기준(게이트)**

- `npm run validate:content`, `npm run typecheck`, `npm test` 통과.
- 같은 키워드·분위기·변형이면 항상 같은 후보 5개, 변형을 바꾸면 후보가 바뀐다(테스트로 고정).
- 홈 → 설정 → 후보 → 선택 → 저장 후 새로고침해도 홈 목록에 남아 있다.
- 차단 이름을 직접 입력하면 이유가 문장으로 나오고, 상표 안내 문구가 홈·후보 화면에 보인다.
- 키보드만으로 설정 → 후보 선택이 가능하고, 후보 갱신이 스크린리더에 안내된다(`aria-live`).

---

### Phase 2 — 브랜드 키트 편집·템플릿 5종·대비 점검 (1~1.5일)

**목표**: 편집 화면에서 슬로건·팔레트·폰트·심볼·배치를 바꾸면 템플릿 5종 미리보기가 즉시 갱신되고, 대비 경고를 `고치기`로 해결할 수 있다.

- [x] **P2-01 편집 화면 셸 (1h)** — 3열 레이아웃(템플릿 탭 / 미리보기 / 브랜드 설정), 320px에서는 세로 1열, 200% 확대에서 가로 스크롤 없음. store 구독 → `requestAnimationFrame`으로 미리보기 갱신, 저장 상태 표시.
- [x] **P2-02 `fit-text.ts`·`brand-mark.ts` (1.5h)** — 측정 함수 주입형 `fitText`(줄바꿈·축소·`overflow` 플래그, 한글/영문 혼합), 워드마크 배치 3종(가로형·세로형·이름만), 심볼 크기 3단계, 배지 4종(배지 배경은 primary/secondary, 아이콘 색은 토큰 중 자동 대비 선택), 패턴 3종.
- [x] **P2-03 브랜드 키트 컨트롤 (2h)** — 이름 인라인 수정, 슬로건(제안 3개 + 직접 입력 ≤30자), 팔레트 피커(업종·분위기 추천 3개 상단 + 12종 전체, 직접 5색 `<input type="color">`·hex 입력, 이름·느낌·5색 칩 표시), 폰트 페어 4종(선택한 페어만 로드 후 미리보기 재렌더, 로딩 중 이전 폰트 유지), 심볼 피커(24종 + 없음, 태그 필터), 배지·아이콘 색·크기, 워드마크 배치, 배경 패턴.
- [x] **P2-04 간판·로고 카드 템플릿 (1.5h)** — `sign-template.ts`(1200×400, 심볼+이름+슬로건, 패턴 3종, 좌측/중앙 정렬 2종), `logo-template.ts`(1080×1080, 배경 있음/투명, 심볼+이름 또는 심볼만), 미리보기 스케일 컨테이너.
- [x] **P2-05 메뉴판·포스터·가이드 템플릿 + 입력 폼 (2h)** — `menu-template.ts`·`menu-editor.ts`(3~8개, 추가/삭제/위아래 버튼, 이름 ≤20자·가격·설명 ≤30자·추천/인기 배지, 배치 변형 2종), `poster-template.ts`·`poster-editor.ts`(제목 ≤30·소개 ≤80·날짜/시간/장소 ≤30, 변형 2종, D10), `guide-template.ts`(로고 가로·세로, 팔레트 5색 hex, 폰트 이름·견본, 슬로건, 사용 팁 3개, 라이선스·면책).
- [x] **P2-06 대비 경고·`고치기` (1h)** — `contrast-banner.ts`: `대비가 낮아요 (2.8:1) · [고치기]` 배너, 4.5:1 미달 시 경고, 텍스트 색 자동 제안 적용, 결과를 `aria-live`로 안내, 경고를 무시하면 `contrastAcknowledged` 처리(D11), 내보내기 전 확인 모달은 Phase 3 내보내기에 연결.
- [x] **P2-07 접근성·반응형 마감 (1h)** — `fieldset/legend` 그룹, 위/아래 이동 버튼과 포커스 순서 일치, 미리보기 `role="img"` + `aria-label` 요약("간판 미리보기: 구름팝, 슬로건, 대비 5.4:1"), `prefers-reduced-motion`에서 전환·패턴 애니메이션 최소화, 44×44px 터치.
- [x] **P2-08 템플릿 테스트 (1h)** — 단위: `fitText`(긴 이름·슬로건 30자·빈 문자열·혼합 문자), 템플릿 메타 5종, 메뉴 9개 거부, 가이드 hex 5개. E2E: 탭 전환, 컨트롤 변경 즉시 반영, 대비 `고치기`, 최대 길이 넘침 검사, 키보드 순서.
- [x] **P2-09 설계 문서 정합화** — D9·D10·D11 반영.

**완료 기준(게이트)**

- 템플릿 5종이 모든 컨트롤 변경에 100ms 이내로 반영된다(수동 + E2E 확인).
- 최대 길이 입력(이름 12자, 슬로건 30자, 메뉴 8개·이름 20자·설명 30자, 포스터 각 최대)에서 미리보기 텍스트 넘침·잘림 0건.
- 저대비 팔레트·사용자 색에서 경고 배너가 뜨고, `고치기` 후 대비가 4.5:1 이상으로 바뀌며 경고가 사라진다.
- 320px 폭·200% 확대에서 가로 스크롤이 없고, 키보드만으로 탭·컨트롤·메뉴 순서를 조작할 수 있다.
- 새로고침 후 편집 내용이 유지된다.

---

### Phase 3 — 내보내기·저장 마무리·PWA·QA·배포 (1일)

**목표**: 간판·로고 PNG, 메뉴판·포스터·가이드 A4 인쇄(PDF), 프로젝트 관리, 오프라인 동작, 공개 배포까지 끝낸다.

- [x] **P3-01 PNG 내보내기 (1.5h)** — `export/png.ts`: 폰트 로드 대기 → 오프스크린 렌더 → `toPng` → 다운로드 → 정리. 간판 2400×800, 로고 1080/2048(D6)·투명 배경 옵션, 파일명 규칙, 생성 중 상태 표시, 실패 문장·인쇄 대안 안내, 대비 경고 확인 모달 연결.
- [x] **P3-02 A4 인쇄 (1.5h)** — `export/print.ts`, `styles/print.css`: 메뉴판·포스터·가이드 카드, `@page A4 portrait; margin: 0`, mm 고정, UI 숨김, `break-inside: avoid`, `afterprint` 정리. 메뉴 3개 미만·대비 경고 처리(D9·D11).
- [x] **P3-03 저장·프로젝트 관리 마무리 (1h)** — 10개 상한 확인(D8), 복제·이름 변경·삭제 2차 확인·전체 초기화 2차 확인, 저장 실패 배너, `pagehide`·`visibilitychange` flush, 설정 저장.
- [x] **P3-04 PWA·CSP (1.5h)** — 매니페스트, 앱 아이콘 192/512/maskable/apple-touch-icon, 서비스 워커(D5), 폰트 런타임 캐시, 빌드 시 CSP 주입(D4), 오프라인 새로고침·편집·PNG·인쇄 확인, 외부 요청 0건 확인.
- [ ] **P3-05 전체 QA·수정 (1.5h)** — Chromium E2E·axe·320px·키보드·오프라인 검증 완료. 실제 iOS/Android 기기 확인은 남음 — 설계 §9.2 E2E 전체, `@axe-core/playwright` 주요 화면 스캔(치명 위반 0), iOS Safari·Android Chrome 실기기(폰트·PNG 저장·인쇄 PDF), 설계 §9.3 수동 QA, Lighthouse PWA/성능 참고 측정.
- [x] **P3-06 배포·문서 (1h)** — git 저장소·원격 정리와 `base` 경로 확정, `npm run check && npm run test:e2e` 후 GitHub Pages 배포, 배포 URL 스모크 테스트, `README.md`·`docs/LICENSES.md`·`docs/UPDATELOG.md` 정리. 배포 보고에 전체 URL을 포함한다.
- [x] **P3-07 설계 문서 정합화** — D4·D5·D8 반영 및 실측값(폰트 용량·첫 로드 시간) 기록.

**완료 기준(게이트)**

- E2E 전체 통과(오프라인 새로고침 후 편집·인쇄, 외부 요청 0건, CSP 위반 0건 포함).
- 간판 PNG 2400×800, 로고 PNG 1080 또는 2048·투명 알파 채널 확인, 파일명 `tiny-brand_{template}_{YYYYMMDD}.png` 확인.
- 메뉴판·포스터·가이드 인쇄 미리보기(PDF)에서 UI가 보이지 않고 A4 1장에 담기며 텍스트 넘침이 없다.
- 실기기(iOS·Android)에서 폰트 로드·PNG 저장·인쇄(PDF 저장)가 동작한다.
- 배포 URL에 접근 가능하고, 업데이트 내역·라이선스·상표 안내가 실제 화면에 있다.

---

### Phase 4 — 선택 확장 (1~1.5일)

Phase 3 배포 후 별도 사이클로 진행한다. 항목마다 독립적으로 출시할 수 있다.

- [x] **P4-01 프로젝트 JSON 내보내기/가져오기** — `export/project-json.ts`: `{ format: "tiny-brand-lab", version: 1, exportedAt, project }`, 1MB 이하, 스키마·문자열 길이·hex·아이콘/폰트 ID·메뉴 개수 검증, 실패 사유 문장 안내, 가져오기 확인 모달(새 프로젝트로 추가 / 덮어쓰기), 10개 상한 연동.
- [ ] **P4-02 템플릿 확장** (후속 사이클로 남김) — 템플릿 레지스트리(`domain/templates.ts`)에 등록하는 방식으로 현수막(가로), 명함(90×54mm), SNS 프로필·스토리(1080×1920), 컵홀더, 영수증 추가. 우선순위: 명함 → SNS → 현수막.
- [ ] **P4-03 콘텐츠 확장** (후속 사이클로 남김) — 아이콘 24→48, 팔레트 12→24, OFL 폰트 4→6(라이선스·용량 검수 통과분만).
- [x] **P4-04 이름 후보 비교 카드 인쇄** — 후보 5개를 A4 카드로 인쇄(손들기 투표용).
- [x] **P4-05 교사 수업 가이드·상표 검색 체크리스트** — 40분 흐름, 발표 질문, 평가 관찰 포인트(점수 없음), 상표 검색 체크리스트 1장(앱 내 화면 + 인쇄).
- [ ] **P4-06 다국어 UI(한국어·영어)** (후속 사이클로 남김) — UI 문자열 분리부터 선행 리팩터링, 이름 단어 은행·차단 목록은 언어별로 분리.

**완료 기준(게이트)**: Phase 1~3 기능 회귀 없음, 추가 기능마다 단위·E2E 테스트, 라이선스 표기·외부 요청 0건·접근성 기준 유지.

---

## 5. 테스트·품질 게이트

### 5.1 명령

| 목적 | 명령 | 실행 시점 |
| --- | --- | --- |
| 내장 데이터 검증 | `npm run validate:content` | 매 커밋, 빌드 전 |
| 타입 검사 | `npm run typecheck` | 매 커밋 |
| 단위 테스트 | `npm test` | 매 커밋 |
| E2E 테스트 | `npm run test:e2e` | Phase 3부터 매 변경, 배포 전 |
| 프로덕션 빌드 | `npm run build` | 배포 전 |
| 통합 검사 | `npm run check` (`validate:content` + `typecheck` + `test` + `build`) | 배포 전 |

### 5.2 테스트 구현 메모

- **이름 생성**: 고정 시드 스냅샷(후보 5개 이름)과 속성 기반 검사(항상 5개, 길이 2~12자, 중복 없음, 3연속 글자 금지, 차단어 제외, 같은 입력=같은 결과)를 함께 둔다. 변형 0~99에서 실패 0건을 확인한다.
- **대비**: `#000000`/`#ffffff`=21.00, 같은 색=1.00, `#767676`/`#ffffff`=4.54, 잘못된 hex 오류. `suggestReadableText`는 결과 대비 ≥4.5를 항상 보장한다.
- **`fitText`**: 측정 함수를 주입해 jsdom에서 결정적으로 검사한다. 실제 넘침은 E2E에서 `scrollWidth <= clientWidth`, `scrollHeight <= clientHeight`, 텍스트 요소 rect가 안전 영역 안에 있는지로 확인한다.
- **PNG**: 실제 `html-to-image` 렌더로 다운로드 이벤트·파일명을 확인하고, 저장된 PNG의 IHDR 헤더에서 가로·세로 크기와 알파 채널 유무를 검사한다(모킹은 실패 경로 테스트에만 사용).
- **인쇄**: `page.emulateMedia({ media: "print" })`로 UI 숨김·A4 크기를 확인하고, Chromium에서 `page.pdf({ format: "A4", printBackground: true })` 결과를 점검한다.
- **오프라인**: 첫 방문 → 편집 화면 1회 진입(폰트 캐시) → 오프라인 전환 → 새로고침 → 편집·PNG·인쇄. 폰트 캐시 전에는 앱 셸만 뜨고 글꼴은 폴백임을 확인한다.
- **외부 요청 0건**: 모든 요청 URL이 같은 origin 또는 `data:`/`blob:`인지 검사하고, 콘솔의 CSP 위반 0건을 확인한다.
- **접근성**: `@axe-core/playwright`로 홈·설정·후보·편집 화면을 스캔하고, 키보드 전용 시나리오 1개를 E2E에 둔다.

### 5.3 수동 QA·실기기

- 설계 §9.3 콘텐츠·수동 QA 체크리스트를 그대로 수행한다.
- 추가 확인: iOS Safari(파일 저장 방식·인쇄 미리보기), Android Chrome, 320px 폭, 200% 확대, VoiceOver로 후보 선택·대비 경고·미리보기 요약 읽기.
- 구현 중 화면 확인·디버깅은 ego-browser(ego lite)를 사용한다. Playwright 실행 후에는 `browser.close()`를 호출하고 잔여 `headless_shell` 프로세스가 없는지 확인한다.

---

## 6. 리스크와 대응

| 리스크 | 영향 | 대응 | 확인 시점 |
| --- | --- | --- | --- |
| 한글 폰트 용량·로딩 지연 | 편집 첫 렌더 1.5초 초과 | 선택한 페어 2종만 지연 로드, 로딩 중 이전 폰트 유지, 실측 후에만 서브셋 검토(D3) | Phase 1·3 |
| `html-to-image` × CSP·폰트·Safari | PNG 깨짐·빈 이미지 | `connect-src 'self'`(D4), 최신 CSS 색 함수 금지, 자기완결 인라인 SVG, iOS 실기기 확인, 실패 시 인쇄 대안 안내 | Phase 3 |
| 어색한 이름 조합 | 결과물 품질 저하 | 큐레이션한 접미사·수식어만 사용, 12자 제한, 3연속·중복·차단 검사, 교사 검수, 50회 실패 시 안전 후보 | Phase 1 |
| 텍스트 넘침·잘림 | 인쇄·PNG 품질 저하 | `fitText` 주입 측정, 최대 길이 E2E, 최소 크기 미달 시 입력 축소 안내 | Phase 2 |
| 인쇄 결과의 브라우저 차이 | 여백·페이지 분할 어긋남 | mm 고정, `@page margin: 0`, `break-inside: avoid`, Chrome·Safari·Firefox PDF 비교 | Phase 3 |
| PWA 구버전 캐시 | 수정 내용 미반영 | `autoUpdate`, 빌드 해시 precache, 배포 후 새로고침 확인 | Phase 3 |
| localStorage 실패(용량·사생활 모드) | 저장 불가 | 배너 안내, 메모리 상태 유지, Phase 4에서 JSON 백업 안내 | Phase 3 |
| 콘텐츠 제작량(아이콘·팔레트·단어 은행) | 일정 지연 | Phase 1 전반에 분산 배치, 검증 스크립트로 누락 즉시 차단, 아이콘은 단순 도형 원칙 | Phase 1 |
| Phase 4 범위 팽창 | 출시 지연 | Phase 3 배포 후 별도 사이클, 체크리스트 항목 단위로만 추가 | Phase 4 |

---

## 7. 완료 정의(DoD)와 릴리스 체크리스트

Phase 3 배포 전에 아래 항목을 모두 확인한다.

- [x] `npm run check` 통과(콘텐츠 검증·타입 검사·단위 테스트·프로덕션 빌드)
- [x] E2E 전체 통과(오프라인 새로고침 후 편집·인쇄, 외부 요청 0건, CSP 위반 0건 포함)
- [ ] 설계 §9.3 수동 QA 완료, iOS·Android 실기기 확인
- [x] 접근성: 키보드 전용 플로우, axe 치명 위반 0, 320px 폭·200% 확대, 스크린리더 확인
- [x] 템플릿 5종 최대 길이 입력에서 넘침 없음, A4 인쇄 1장
- [x] PNG 규격(간판 2400×800, 로고 1080/2048·투명)과 파일명 규칙 확인
- [x] 오프라인 재로드 후 편집·PNG·인쇄 동작(폰트 캐시 후)
- [x] 라이선스 화면(OFL 4종·`html-to-image`·자체 제작 고지)과 `docs/LICENSES.md` 일치
- [x] 상표 안내 문구(홈·후보·가이드·도움말·가이드 카드) 확인
- [x] 업데이트 내역 버튼·모달 동작, `docs/UPDATELOG.md` 최신 내용 반영
- [x] 배포 URL 접근 가능, 배포 보고에 전체 URL 포함

---

## 8. 작업 규칙

- **업데이트 내역**: 코드·화면·문서가 바뀔 때마다 `docs/UPDATELOG.md` 맨 위 오늘 날짜 섹션(이미 있으면 그 섹션에 덧붙임)에 쉬운 말로 기록한다. `CHANGELOG.md`가 생기면 같은 내용을 버전과 함께 기록한다. 커밋·배포 요청 시 업데이트 내역 변경분을 반드시 함께 포함하고, 마무리 보고에 기록했다는 사실을 알린다.
- **다음 단계 버튼**: `새 브랜드 만들기`, `이름 후보 만들기`, 후보 `선택`, 대비 미달 시 `고치기`, `PNG 저장`·`인쇄` 같은 주 행동 버튼에 `btn-pulse`(금빛 링)를 적용하고, `prefers-reduced-motion`에서는 끈다. 화면마다 다음 단계 버튼이 빠지지 않았는지 확인한다.
- **브라우저 확인**: 구현 중 화면 확인은 ego-browser를 사용하고, 자동 테스트 실행 후에는 브라우저와 백그라운드 프로세스를 정리한다.
- **배포 보고**: 배포가 끝나면 배포 페이지의 전체 URL을 함께 보고한다.
- **비밀 정보 없음**: 서버·API·계정이 없는 정적 앱이라 API 키나 비밀 값이 없다. 앞으로도 추가하지 않는다.

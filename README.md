# 브랜드 간판 연구소 (Tiny Brand Lab)

키워드와 분위기를 고르면 이름 후보 5개가 나오고, 팔레트·폰트·SVG 아이콘으로 간판·로고 카드·메뉴판·포스터·브랜드 가이드 카드를 30분 안에 완성하는 브랜딩 스튜디오입니다.

- 정적 웹 앱(PWA) · 서버·API·AI 없음 · 외부 요청 0건 · 오프라인 동작
- Vite + TypeScript(Vanilla) + DOM/SVG, PNG 저장은 `html-to-image`, A4 인쇄는 브라우저 인쇄(PDF 저장)
- 이름·팔레트·폰트·심볼·배치는 모두 결정적 규칙으로 만들어 수업에서 결과를 비교·재현하기 쉬움
- 브랜드 데이터는 이 기기의 브라우저 저장소(localStorage)에만 최대 10개 저장
- 배포 주소: https://wbmaker2.github.io/tiny-brand-lab/ (GitHub Pages, `main` 브랜치에 푸시하면 Actions가 검증·E2E·배포)

## 실행

```bash
npm install
npm run dev        # 개발 서버
npm run build      # 프로덕션 빌드 (dist/)
npm run preview    # 빌드 결과 미리보기 (http://localhost:4173)
npm run check      # 콘텐츠 검증 + 타입 검사 + 단위 테스트 + 빌드
npm run test:e2e   # Playwright E2E (빌드·미리보기 자동 실행)
```

GitHub Pages용 빌드는 `npm run build:pages`를 씁니다(`BASE_PATH=/tiny-brand-lab/`). 저장소 이름이 다르면 `package.json`의 `build:pages`에서 경로를 바꿔 주세요.

## 폴더 구조

```
├── docs/                       설계·구현 계획·업데이트 내역·라이선스
├── public/fonts/               OFL 폰트 4종 woff2 + OFL.txt
├── public/icons/               PWA 앱 아이콘·파비콘
├── scripts/                    내장 데이터 검증, 앱 아이콘 생성
├── src/
│   ├── data/                   태그 40·이름 단어 은행·팔레트 12·폰트 4·아이콘 24·슬로건
│   ├── domain/                 순수 함수(이름 생성·대비·팔레트·브랜드·템플릿 규칙)
│   ├── render/                 템플릿 5종 렌더러·워드마크·fitText·패턴
│   ├── export/                 PNG 저장·A4 인쇄·프로젝트 JSON
│   ├── app/                    스토어·라우터·폰트 로더·초안
│   ├── storage/                localStorage 안전 래퍼
│   ├── ui/                     화면과 컨트롤
│   └── styles/                 앱 UI·인쇄 CSS
└── tests/                      Vitest 단위 테스트, Playwright E2E
```

## 주요 기능

- **브랜드 설정**: 업종 5종, 키워드 2개(추천 태그 40개 또는 직접 입력), 분위기 4종(귀여움·단정·유쾌·전통)
- **이름 후보 5개**: FNV-1a 시드 기반 결정적 생성, `다른 느낌 보기`(변형 31가지), 직접 정하기(차단 목록·문자·길이 검증)
- **브랜드 키트 편집**: 슬로건 제안 3개, 팔레트 12종+직접 5색, OFL 폰트 페어 4종, 심볼 24종+배지·크기·색, 워드마크 배치 3종, 패턴 3종
- **대비 자동 점검**: WCAG 대비율 계산, 4.5:1 미만이면 경고와 `고치기`(글자색을 읽기 쉬운 색으로 조정), 무시하고 저장할 때는 확인 창
- **템플릿 5종**: 간판(1200×400 → PNG 2400×800), 로고 카드(1080×1080 → PNG 1080/2048, 투명 배경), 메뉴판(A4·PNG 1240×1754), 포스터(A4), 브랜드 가이드 카드(A4)
- **저장·이동**: 500ms 자동 저장, 최대 10개, 복제·이름 변경·삭제·전체 삭제, 프로젝트 JSON 내보내기/가져오기
- **수업 자료**: 이름 후보 5개 비교 카드 인쇄(A4), 교사 수업 가이드(40분 흐름·발표 질문·관찰 포인트), 상표 검색 체크리스트 인쇄(A4), 홈의 업데이트 내역·도움말·라이선스
- **PWA**: 앱 셸은 첫 방문 뒤 오프라인에서 열리고, 편집 화면에서 한 번 쓴 폰트는 오프라인에서도 쓸 수 있음

## 라이선스

폰트는 모두 SIL Open Font License 1.1이며, 아이콘·패턴·팔레트는 자체 제작입니다. 자세한 내용은 [`docs/LICENSES.md`](docs/LICENSES.md)를 보세요.

## 문서

- [설계 문서](docs/design/tiny-brand-lab.md)
- [구현 계획](docs/plans/tiny-brand-lab-implementation-plan.md)
- [업데이트 내역](docs/UPDATELOG.md)
- [라이선스](docs/LICENSES.md)

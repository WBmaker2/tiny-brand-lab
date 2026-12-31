# 라이선스

브랜드 간판 연구소(Tiny Brand Lab)에 들어 있는 콘텐츠와 오픈 소스의 라이선스를 정리한 문서입니다.
앱 안의 **홈 → 라이선스**에서도 이 문서를 그대로 볼 수 있습니다.

## 1. 직접 만든 콘텐츠

다음 콘텐츠는 이 앱을 위해 직접 만들었으며, 별도의 라이선스 제한 없이 수업·작업물·인쇄물에 자유롭게 쓸 수 있습니다.

- 브랜드 심볼 48종 SVG 아이콘 (`src/data/icons.ts`)
- 배경 패턴 3종(단색·점·줄무늬)
- 팔레트 24종 (`src/data/palettes.ts`)
- 이름 단어 은행·차단 목록 (`src/data/naming.ts`), 추천 키워드 태그 40개 (`src/data/tags.ts`)
- 슬로건 문구 템플릿 (`src/data/slogans.ts`)
- 앱 로고와 아이콘 (`public/icons/`, `src/ui/app-logo.ts`)

유명 브랜드·캐릭터의 로고나 이름을 모방하지 않았습니다. 이름 후보는 아이디어용이며, 실제 사용 전에는 공식 상표 검색으로 중복을 확인해야 합니다.

## 2. 폰트 (SIL Open Font License 1.1)

앱에는 아래 OFL 폰트 6종의 woff2 파일이 들어 있습니다. 각 폰트의 저작권 표시와 OFL 전문은 `public/fonts/<폰트 폴더>/OFL.txt`에 있습니다.

| 폰트 | 폴더 | 저작권 | 출처 |
| --- | --- | --- | --- |
| Gowun Dodum (고운돋움) | `public/fonts/GowunDodum/` | Copyright 2021 The Gowun Dodum Project Authors (https://github.com/yangheeryu/Gowun-Dodum) | https://github.com/google/fonts/tree/main/ofl/gowundodum |
| Jua (주아) | `public/fonts/Jua/` | Copyright 2018 The Jua Project Authors | https://github.com/google/fonts/tree/main/ofl/jua |
| Black Han Sans (검은고딕) | `public/fonts/BlackHanSans/` | Copyright 2015 The Black Han Sans Project Authors (https://github.com/zesstype/Black-Han-Sans) | https://github.com/google/fonts/tree/main/ofl/blackhansans |
| Nanum Myeongjo (나눔명조) | `public/fonts/NanumMyeongjo/` | Copyright (c) 2010, NHN Corporation (http://www.nhncorp.com), with Reserved Font Name Nanum, Naver Nanum, NanumGothic, Naver NanumGothic, NanumMyeongjo, Naver NanumMyeongjo, NanumBrush, Naver NanumBrush, NanumPen, Naver NanumPen | https://github.com/google/fonts/tree/main/ofl/nanummyeongjo |
| Gowun Batang (고운바탕) | `public/fonts/GowunBatang/` | Copyright 2021 The Gowun Batang Project Authors (https://github.com/yangheeryu/Gowun-Batang) | https://github.com/google/fonts/tree/main/ofl/gowunbatang |
| Do Hyeon (도현) | `public/fonts/DoHyeon/` | Copyright 2018 The Do Hyeon Project Authors | https://github.com/google/fonts/tree/main/ofl/dohyeon |

### SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide development of collaborative font projects, to support the font creation efforts of academic and linguistic communities, and to provide a free and open framework in which fonts may be shared and improved in partnership with others.

The OFL allows the licensed fonts to be used, studied, modified and redistributed freely as long as they are not sold by themselves. The fonts, including any derivative works, can be bundled, embedded, redistributed and/or sold with any software provided that any reserved names are not used by derivative works. The fonts and derivatives, however, cannot be released under any other type of license. The requirement for fonts to remain under this license does not apply to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright Holder(s) under this license and clearly marked as such. This may include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the copyright statement(s).

"Original Version" refers to the collection of Font Software components as distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting, or substituting -- in part or in whole -- any of the components of the Original Version, by changing formats or by porting the Font Software to a new environment.

"Author" refers to any designer, engineer, programmer, technical writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining a copy of the Font Software, to use, study, copy, merge, embed, modify, redistribute, and sell modified and unmodified copies of the Font Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components, in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled, redistributed and/or sold with any software, provided that each copy contains the above copyright notice and this license. These can be included either as stand-alone text files, human-readable headers or in the appropriate machine-readable metadata fields within text or binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font Name(s) unless explicit written permission is granted by the corresponding Copyright Holder. This restriction only applies to the primary font name as presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font Software shall not be used to promote, endorse or advertise any Modified Version, except to acknowledge the contribution(s) of the Copyright Holder(s) and the Author(s) or with their explicit written permission.

5) The Font Software, modified or unmodified, in part or in whole, must be distributed entirely under this license, and must not be distributed under any other license. The requirement for fonts to remain under this license does not apply to any document created using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM OTHER DEALINGS IN THE FONT SOFTWARE.

## 3. 오픈 소스 소프트웨어

### html-to-image (MIT License)

템플릿 화면을 PNG로 저장할 때 씁니다. 버전 2.3.99.

```text
MIT License

Copyright (c) 2017-2026 W.Y.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### qrcode-generator (MIT License)

포스터·SNS 스토리 템플릿의 QR 코드를 만들 때 씁니다. 버전 2.0.4. Copyright (c) 2012 Kazuhiko Arase. 소스: https://github.com/kazuhikoarase/qrcode-generator

```text
MIT License

Copyright (c) 2012 Kazuhiko Arase

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### 오프라인 캐시 (Workbox, MIT License)

`vite-plugin-pwa`가 만드는 서비스 워커에 Workbox 런타임이 포함됩니다. Copyright (c) 2016 Google LLC. MIT License (https://github.com/GoogleChrome/workbox).

### 개발 도구 (앱 결과물에는 포함되지 않음)

- Vite (MIT), TypeScript (Apache-2.0), Vitest (MIT), Playwright (Apache-2.0), vite-plugin-pwa (MIT), @axe-core/playwright (Mozilla Public License 2.0). 각 라이선스 전문은 `node_modules`의 해당 패키지에 있습니다.

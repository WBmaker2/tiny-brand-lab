import { defineConfig, type Plugin } from "vitest/config";
import { VitePWA } from "vite-plugin-pwa";

/**
 * 빌드 결과물에만 CSP <meta>를 넣는다.
 * 개발 서버는 HMR(인라인 스크립트·웹소켓)을 쓰기 때문에 개발 중에는 적용하지 않는다.
 * connect-src는 'self'다. html-to-image가 같은 출처의 폰트를 fetch로 읽어 data URL로
 * 심기 때문에 'none'이면 PNG 생성이 막힌다(구현 계획 D4). 외부 요청은 여전히 0건이다.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "media-src 'none'",
  "object-src 'none'",
  // html-to-image가 복제한 문서에 같은 출처의 <base>를 넣기 때문에 'none'이면 위반이 기록된다.
  // 같은 출처만 허용하므로 외부 요청은 여전히 0건이다.
  "base-uri 'self'",
  "form-action 'none'",
].join("; ");

function injectCsp(): Plugin {
  return {
    name: "tiny-brand-lab:inject-csp",
    apply: "build",
    transformIndexHtml(html) {
      return html.replace(
        "<head>",
        `<head>\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`,
      );
    },
  };
}

const base = process.env.BASE_PATH || "/";

export default defineConfig({
  base,
  plugins: [
    injectCsp(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "auto",
      includeAssets: ["icons/favicon.svg", "icons/apple-touch-icon.png"],
      manifest: {
        name: "브랜드 간판 연구소",
        short_name: "간판 연구소",
        description:
          "키워드와 분위기를 고르면 이름 후보가 나오고, 팔레트·폰트·SVG 아이콘으로 간판·로고·메뉴판·포스터·브랜드 가이드 카드를 30분 안에 완성하는 브랜딩 스튜디오",
        lang: "ko",
        dir: "ltr",
        start_url: "./",
        scope: "./",
        display: "standalone",
        orientation: "any",
        background_color: "#FFF8E7",
        theme_color: "#2B2D42",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "icons/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        // 앱 셸·데이터·앱 아이콘은 미리 캐시한다. 폰트는 용량이 있어 첫 사용 시 런타임 캐시한다.
        globPatterns: ["**/*.{js,css,html,svg,png,ico,webmanifest}"],
        globIgnores: ["fonts/**", "**/OFL.txt"],
        navigateFallback: "index.html",
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin && /\/fonts\/.+\/[-A-Za-z0-9]+\.woff2$/.test(url.pathname),
            handler: "CacheFirst",
            options: {
              cacheName: "tiny-brand-lab-fonts-v1",
              // 오프라인 전환 뒤에도 캐시가 맞도록 Vary(Origin) 검사를 건너뛴다.
              matchOptions: { ignoreVary: true },
              expiration: { maxEntries: 12 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  build: {
    target: "es2022",
    sourcemap: false,
    chunkSizeWarningLimit: 900,
  },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node",
    reporters: ["default"],
  },
});

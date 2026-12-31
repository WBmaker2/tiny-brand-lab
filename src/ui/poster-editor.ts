import { isValidPosterLink } from "../domain/templates";
import {
  normalizeWhitespace,
  POSTER_LINK_MAX,
  POSTER_SCHEDULE_MAX,
  sliceChars,
} from "../domain/text";
import type { BrandProject, PosterFields } from "../domain/types";
import { L } from "../i18n/lang";
import { h } from "./dom";
import { createTextField, type TextFieldHandle } from "./fields";
import type { KitControl, KitControlContext } from "./kit-context";
import { createSegmented } from "./segmented";

type PosterKey = keyof PosterFields;

type FieldDescriptor = {
  key: PosterKey;
  id: string;
  label: string;
  max: number;
  placeholder: string;
  hint?: string;
  multiline?: boolean;
  rows?: number;
  required?: boolean;
  showCount?: boolean;
};

function getDescriptors(): FieldDescriptor[] {
  return [
    {
      key: "eventTitle",
      id: "poster-title",
      label: L("행사 제목 (필수)", "Event title (required)"),
      max: 30,
      placeholder: L("예: 겨울 별빛 전시회", "e.g. Winter Starlight Exhibition"),
      hint: L(
        "포스터 가운데에 크게 들어가요. 30자까지 쓸 수 있어요.",
        "Appears large in the center of the poster. Up to 30 characters.",
      ),
      showCount: true,
      required: true,
    },
    {
      key: "intro",
      id: "poster-intro",
      label: L("한 줄 소개 (선택)", "One-line intro (optional)"),
      max: 80,
      placeholder: L(
        "예: 우리 반이 만든 그림과 공예를 모았어요.",
        "e.g. A collection of drawings and crafts made by our class.",
      ),
      multiline: true,
      rows: 2,
      showCount: true,
    },
    {
      key: "date",
      id: "poster-date",
      label: L("날짜 (선택)", "Date (optional)"),
      max: 30,
      placeholder: L("예: 12월 30일~1월 5일", "e.g. Dec 30 – Jan 5"),
    },
    {
      key: "time",
      id: "poster-time",
      label: L("시간 (선택)", "Time (optional)"),
      max: 30,
      placeholder: L("예: 오전 10시~오후 4시", "e.g. 10 a.m. – 4 p.m."),
    },
    {
      key: "place",
      id: "poster-place",
      label: L("장소 (선택)", "Place (optional)"),
      max: 30,
      placeholder: L("예: 2층 어울림홀", "e.g. 2F Community Hall"),
    },
    {
      key: "schedule",
      id: "poster-schedule",
      label: L("프로그램·시간표 (선택)", "Schedule (optional)"),
      max: POSTER_SCHEDULE_MAX,
      placeholder: L(
        "한 줄에 하나씩 적어요.\n예: 1시 팝콘 체험\n2시 그림 그리기\n3시 마무리 공연",
        "One item per line.\ne.g. 1 p.m. Popcorn workshop\n2 p.m. Drawing\n3 p.m. Closing show",
      ),
      hint: L(
        "한 줄에 하나씩, 최대 6줄까지 포스터와 SNS 스토리에 보여요.",
        "One item per line, up to 6 lines, shown on the poster and SNS story.",
      ),
      multiline: true,
      rows: 3,
      showCount: true,
    },
    {
      key: "link",
      id: "poster-link",
      label: L("QR 링크 (선택)", "QR link (optional)"),
      max: POSTER_LINK_MAX,
      placeholder: "https://...",
      hint: L(
        "http:// 또는 https://로 시작하는 주소를 넣으면 포스터·스토리에 QR 코드가 생겨요.",
        "Enter an address starting with http:// or https:// to add a QR code to the poster and story.",
      ),
    },
  ];
}

const isLinkField = (key: PosterKey): boolean => key === "link";
const isScheduleField = (key: PosterKey): boolean => key === "schedule";

/** 프로그램·시간표: 줄바꿈은 살리고 빈 줄과 줄 끝 공백만 정리한다 */
function normalizeSchedule(value: string): string {
  return value
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 0)
    .join("\n");
}

/** 포스터 입력: 행사 제목(필수), 한 줄 소개·날짜·시간·장소(비면 숨김), 배치 변형 2종 */
export function createPosterEditor(ctx: KitControlContext): KitControl {
  const fields = new Map<PosterKey, { descriptor: FieldDescriptor; handle: TextFieldHandle }>();

  for (const descriptor of getDescriptors()) {
    let handle!: TextFieldHandle;
    handle = createTextField({
      id: descriptor.id,
      label: descriptor.label,
      value: ctx.getProject().poster[descriptor.key],
      maxLength: descriptor.max,
      placeholder: descriptor.placeholder,
      multiline: descriptor.multiline,
      rows: descriptor.rows,
      hint: descriptor.hint,
      showCount: descriptor.showCount ?? false,
      onInput: (value) => {
        const filtered = isScheduleField(descriptor.key)
          ? sliceChars(
              value
                .replace(/\r\n?/g, "\n")
                .replace(/[\u0000-\u0009\u000B\u000C\u000E-\u001F\u007F]/g, "")
                .replace(/\n{2,}/g, "\n"),
              descriptor.max,
            )
          : sliceChars(value.replace(/[\u0000-\u001F\u007F]/g, ""), descriptor.max);
        if (filtered !== value) handle.setValue(filtered);
        if (descriptor.required) {
          if (filtered.trim().length > 0) handle.setError(null);
        }
        if (isLinkField(descriptor.key)) handle.setError(null);
        const poster = ctx.getProject().poster;
        ctx.update({ poster: { ...poster, [descriptor.key]: filtered } });
      },
      onBlur: (value) => {
        const cleaned = isScheduleField(descriptor.key) ? normalizeSchedule(value) : normalizeWhitespace(value);
        if (cleaned !== value) handle.setValue(cleaned);
        const poster = ctx.getProject().poster;
        if (cleaned !== poster[descriptor.key]) {
          ctx.update({ poster: { ...poster, [descriptor.key]: cleaned } });
        }
        if (descriptor.required) {
          if (cleaned.length === 0) handle.setError(L("행사 제목을 입력해 주세요.", "Please enter an event title."));
          else handle.setError(null);
        }
        if (isLinkField(descriptor.key)) {
          if (cleaned.length > 0 && !isValidPosterLink(cleaned)) {
            handle.setError(
              L(
                "http:// 또는 https://로 시작하는 주소를 적어 주세요.",
                "Please enter an address starting with http:// or https://.",
              ),
            );
          } else {
            handle.setError(null);
          }
        }
      },
    });
    fields.set(descriptor.key, { descriptor, handle });
  }

  const layoutGroup = createSegmented<BrandProject["posterLayout"]>({
    name: "kit-poster-layout",
    label: L("포스터 배치", "Poster layout"),
    options: [
      { value: "center", label: L("가운데 정렬", "Centered") },
      { value: "split", label: L("위쪽 띠", "Top band") },
    ],
    onChange: (value) => ctx.update({ posterLayout: value }),
  });

  const el = h(
    "div",
    { class: "poster-editor" },
    h("p", {
      class: "field__hint",
      text: L(
        "행사 제목만 꼭 필요해요. 날짜·시간·장소·한 줄 소개를 비우면 포스터에서 그 줄이 빠져요.",
        "Only the event title is required. Leave date, time, place, or intro blank and those lines are omitted from the poster.",
      ),
    }),
    ...[...fields.values()].map(({ handle }) => handle.wrap),
    layoutGroup.el,
  );

  return {
    el,
    sync: (project: BrandProject) => {
      for (const key of fields.keys()) {
        const entry = fields.get(key);
        if (!entry) continue;
        entry.handle.setValue(project.poster[key]);
        if (entry.descriptor.required && project.poster[key].trim().length > 0) {
          entry.handle.setError(null);
        }
      }
      layoutGroup.sync(project.posterLayout);
    },
  };
}

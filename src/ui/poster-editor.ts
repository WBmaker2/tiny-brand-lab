import {
  normalizeWhitespace,
  sliceChars,
} from "../domain/text";
import type { BrandProject, PosterFields } from "../domain/types";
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

const DESCRIPTORS: FieldDescriptor[] = [
  {
    key: "eventTitle",
    id: "poster-title",
    label: "행사 제목 (필수)",
    max: 30,
    placeholder: "예: 겨울 별빛 전시회",
    hint: "포스터 가운데에 크게 들어가요. 30자까지 쓸 수 있어요.",
    showCount: true,
    required: true,
  },
  {
    key: "intro",
    id: "poster-intro",
    label: "한 줄 소개 (선택)",
    max: 80,
    placeholder: "예: 우리 반이 만든 그림과 공예를 모았어요.",
    multiline: true,
    rows: 2,
    showCount: true,
  },
  { key: "date", id: "poster-date", label: "날짜 (선택)", max: 30, placeholder: "예: 12월 30일~1월 5일" },
  { key: "time", id: "poster-time", label: "시간 (선택)", max: 30, placeholder: "예: 오전 10시~오후 4시" },
  { key: "place", id: "poster-place", label: "장소 (선택)", max: 30, placeholder: "예: 2층 어울림홀" },
];

/** 포스터 입력: 행사 제목(필수), 한 줄 소개·날짜·시간·장소(비면 숨김), 배치 변형 2종 */
export function createPosterEditor(ctx: KitControlContext): KitControl {
  const fields = new Map<PosterKey, { descriptor: FieldDescriptor; handle: TextFieldHandle }>();

  for (const descriptor of DESCRIPTORS) {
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
        const filtered = sliceChars(value.replace(/[\u0000-\u001F\u007F]/g, ""), descriptor.max);
        if (filtered !== value) handle.setValue(filtered);
        if (descriptor.required) {
          if (filtered.trim().length > 0) handle.setError(null);
        }
        const poster = ctx.getProject().poster;
        ctx.update({ poster: { ...poster, [descriptor.key]: filtered } });
      },
      onBlur: (value) => {
        const cleaned = normalizeWhitespace(value);
        if (cleaned !== value) handle.setValue(cleaned);
        const poster = ctx.getProject().poster;
        if (cleaned !== poster[descriptor.key]) {
          ctx.update({ poster: { ...poster, [descriptor.key]: cleaned } });
        }
        if (descriptor.required) {
          if (cleaned.length === 0) handle.setError("행사 제목을 입력해 주세요.");
          else handle.setError(null);
        }
      },
    });
    fields.set(descriptor.key, { descriptor, handle });
  }

  const layoutGroup = createSegmented<BrandProject["posterLayout"]>({
    name: "kit-poster-layout",
    label: "포스터 배치",
    options: [
      { value: "center", label: "가운데 정렬" },
      { value: "split", label: "위쪽 띠" },
    ],
    onChange: (value) => ctx.update({ posterLayout: value }),
  });

  const el = h(
    "div",
    { class: "poster-editor" },
    h("p", {
      class: "field__hint",
      text: "행사 제목만 꼭 필요해요. 날짜·시간·장소·한 줄 소개를 비우면 포스터에서 그 줄이 빠져요.",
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

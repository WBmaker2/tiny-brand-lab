import { validateCustomName } from "../domain/naming";
import { L } from "../i18n/lang";
import { createTextField, type TextFieldHandle } from "./fields";
import { openModal } from "./modal";

/** 브랜드 이름 바꾸기 대화상자. 확인하면 정리된 이름, 취소하면 null */
export function openRenameDialog(currentName: string): Promise<string | null> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: string | null) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    let field: TextFieldHandle | undefined;

    const submit = () => {
      if (!field) return;
      const result = validateCustomName(field.input.value);
      if (!result.ok) {
        field.setError(result.reason);
        field.input.focus();
        return;
      }
      finish(result.normalized);
      handle.close();
    };

    const handle = openModal({
      title: L("브랜드 이름 바꾸기", "Rename brand"),
      size: "sm",
      onClose: () => finish(null),
      content: () => {
        field = createTextField({
          id: "rename-input",
          label: L("새 이름", "New name"),
          value: currentName,
          maxLength: 12,
          showCount: true,
          hint: L(
            "2~12자, 한글·영문·숫자·공백. 사용 전 상표 검색으로 확인하세요.",
            "2–12 characters: Korean/English letters, numbers, spaces. Check trademarks before use.",
          ),
          onKeydown: (event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              submit();
            }
          },
        });
        return field.wrap;
      },
      buttons: [
        {
          label: L("취소", "Cancel"),
          variant: "ghost",
          action: (close) => {
            finish(null);
            close();
          },
        },
        {
          label: L("저장", "Save"),
          variant: "primary",
          autofocus: true,
          action: () => submit(),
        },
      ],
    });
  });
}

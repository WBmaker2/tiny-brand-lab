import { expect, test, type Page } from "@playwright/test";
import { reachCandidates, startBrand, waitSaved } from "./helpers";

const KEY_PROJECTS = "tiny-brand-lab:v1:projects";

function seedProjects(count: number) {
  const base = 1_700_000_000_000;
  return Array.from({ length: count }, (_, i) => ({
    id: `seed-${i}`,
    name: `브랜드 ${i}`,
    createdAt: base + i * 1000,
    updatedAt: base + i * 1000,
    useCase: "other",
    keywords: ["빵", "꿀"],
    tone: "cute",
  }));
}

async function seedViaStorage(page: Page, projects: unknown[]): Promise<void> {
  await page.addInitScript(
    ([key, value]) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, value);
    },
    [KEY_PROJECTS, JSON.stringify(projects)] as const,
  );
  await page.goto("/");
  await expect(page.locator(".brand-card")).toHaveCount(projects.length);
}

test.describe("프로젝트 저장·관리", () => {
  test("10개 상한: 11번째는 가장 오래된 브랜드를 확인한 뒤 저장한다", async ({ page }) => {
    await seedViaStorage(page, seedProjects(10));
    await expect(page.locator(".section-count")).toHaveText("(10 / 10)");

    // 새 브랜드 → 후보 선택 → 10개 상한 확인 창
    await page.getByTestId("new-brand").click();
    await page.locator("#keyword-1").fill("별");
    await page.locator("#keyword-2").fill("꿈");
    await page.getByTestId("make-names").click();
    await expect(page.locator(".candidate-card")).toHaveCount(5);
    const newName = (await page.locator(".candidate-card__name").first().textContent()) ?? "";
    await page.locator(".candidate-card__select").first().click();
    const dialog = page.getByRole("dialog", { name: "브랜드가 이미 10개예요" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("브랜드 0");
    // 취소하면 저장되지 않는다
    await dialog.getByRole("button", { name: "취소" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL(/#\/names$/);

    // 다시 선택 → 삭제하고 저장
    await page.locator(".candidate-card__select").first().click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "삭제하고 저장" }).click();
    await expect(page.locator(".kit")).toBeVisible();
    await expect(page.locator(".app-header__title")).toHaveText(newName);
    await waitSaved(page);

    const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "[]"), KEY_PROJECTS);
    expect(stored).toHaveLength(10);
    expect(stored.some((p: { name: string }) => p.name === "브랜드 0")).toBe(false);
    expect(stored.some((p: { name: string }) => p.name === newName)).toBe(true);

    await page.locator(".app-header__back").click();
    await expect(page.locator(".brand-card")).toHaveCount(10);
    await expect(page.locator(".section-count")).toHaveText("(10 / 10)");
    await expect(page.locator(".brand-card").filter({ hasText: "브랜드 0" })).toHaveCount(0);
  });

  test("복제·이름 변경·삭제 2차 확인·전체 삭제 2차 확인", async ({ page }) => {
    await startBrand(page);
    await waitSaved(page);
    await page.locator(".app-header__back").click();
    await expect(page.locator(".brand-card")).toHaveCount(1);
    const firstCard = page.locator(".brand-card").first();
    const firstName = (await firstCard.locator(".brand-card__name a").textContent()) ?? "";

    // 복제
    await firstCard.getByRole("button", { name: `${firstName} 복제` }).click();
    await expect(page.locator(".brand-card")).toHaveCount(2);
    await expect(page.locator(".brand-card").filter({ hasText: `${firstName} 복사` })).toHaveCount(1);
    await expect(page.locator(".toast")).toContainText("만들었어요");
    await expect(page.locator(".section-count")).toHaveText("(2 / 10)");

    // 이름 변경: 차단 이름은 오류, 정상 이름은 저장
    const copyCard = page.locator(".brand-card").filter({ hasText: `${firstName} 복사` });
    await copyCard.getByRole("button", { name: `${firstName} 복사 이름 변경` }).click();
    const renameDialog = page.getByRole("dialog", { name: "브랜드 이름 바꾸기" });
    await expect(renameDialog).toBeVisible();
    await expect(page.locator("#rename-input")).toHaveValue(`${firstName} 복사`);
    await page.locator("#rename-input").fill("스타벅스");
    await renameDialog.getByRole("button", { name: "저장" }).click();
    await expect(page.locator("#rename-input-error")).toContainText("다른 이름을 생각해 보세요");
    await expect(renameDialog).toBeVisible();
    await page.locator("#rename-input").fill("별그림 공방");
    await page.locator("#rename-input").press("Enter");
    await expect(renameDialog).toHaveCount(0);
    await expect(page.locator(".brand-card").filter({ hasText: "별그림 공방" })).toHaveCount(1);

    // 삭제: 취소하면 남고, 확인하면 지워진다
    const originalCard = page.locator(".brand-card").filter({ hasText: firstName }).first();
    await originalCard.getByRole("button", { name: `${firstName} 삭제` }).click();
    const deleteDialog = page.getByRole("dialog", { name: "브랜드를 삭제할까요?" });
    await expect(deleteDialog).toBeVisible();
    await expect(deleteDialog).toContainText(firstName);
    await deleteDialog.getByRole("button", { name: "취소" }).click();
    await expect(page.locator(".brand-card")).toHaveCount(2);
    await originalCard.getByRole("button", { name: `${firstName} 삭제` }).click();
    await deleteDialog.getByRole("button", { name: "삭제" }).click();
    await expect(page.locator(".brand-card")).toHaveCount(1);
    await expect(page.locator(".brand-card").filter({ hasText: "별그림 공방" })).toHaveCount(1);
    const afterDelete = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "[]"), KEY_PROJECTS);
    expect(afterDelete).toHaveLength(1);
    expect(afterDelete[0].name).toBe("별그림 공방");

    // 전체 삭제: 취소 → 유지, 확인 → 모두 삭제
    await page.getByTestId("clear-all").click();
    const clearDialog = page.getByRole("dialog", { name: "전체 삭제할까요?" });
    await expect(clearDialog).toBeVisible();
    await expect(clearDialog).toContainText("되돌릴 수 없어요");
    await clearDialog.getByRole("button", { name: "취소" }).click();
    await expect(page.locator(".brand-card")).toHaveCount(1);
    await page.getByTestId("clear-all").click();
    await clearDialog.getByRole("button", { name: "전체 삭제" }).click();
    await expect(page.locator(".brand-card")).toHaveCount(0);
    await expect(page.locator(".empty-state")).toBeVisible();
    await expect(page.getByTestId("clear-all")).toBeDisabled();
    const cleared = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "[]"), KEY_PROJECTS);
    expect(cleared).toEqual([]);
  });

  test("자동 저장: 500ms 뒤 저장되고 새 탭에서도 복원된다", async ({ page, context }) => {
    await startBrand(page);
    await page.locator("#kit-name").fill("저장테스트");
    await page.locator("#kit-slogan").fill("자동 저장되는 슬로건");
    await expect(page.getByTestId("save-status")).toHaveText("저장 중…");
    await waitSaved(page);
    const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "[]"), KEY_PROJECTS);
    expect(saved[0].name).toBe("저장테스트");
    expect(saved[0].slogan).toBe("자동 저장되는 슬로건");

    // 같은 브라우저의 새 탭에서도 보인다 (localStorage 공유)
    const secondTab = await context.newPage();
    await secondTab.goto("/");
    await expect(secondTab.locator(".brand-card")).toHaveCount(1);
    await expect(secondTab.locator(".brand-card__name")).toHaveText("저장테스트");
    await secondTab.locator(".brand-card__actions a").click();
    await expect(secondTab.locator("#kit-name")).toHaveValue("저장테스트");
    await expect(secondTab.locator("#kit-slogan")).toHaveValue("자동 저장되는 슬로건");
    await secondTab.close();
  });

  test("잘못된 저장 데이터는 건너뛰고 안내한다", async ({ page }) => {
    await page.addInitScript((key) => {
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, JSON.stringify([{ id: "ok-1", name: "살아남은 브랜드" }, { name: "id 없음" }, null, "{broken"]));
      }
    }, KEY_PROJECTS);
    await page.goto("/");
    await expect(page.locator(".brand-card")).toHaveCount(1);
    await expect(page.locator(".brand-card__name")).toHaveText("살아남은 브랜드");
    const notice = page.locator(".callout--error");
    await expect(notice).toContainText("일부를 읽지 못해 건너뛰었어요");
    await notice.getByRole("button", { name: "확인" }).click();
    await expect(notice).toHaveCount(0);
  });

  test("초안은 sessionStorage에만 있어 새 탭으로 이어지지 않는다", async ({ page, context }) => {
    await reachCandidates(page);
    const key = "tiny-brand-lab:v1:draft";
    expect(await page.evaluate((k) => sessionStorage.getItem(k), key)).toBeTruthy();
    expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBeNull();
    // 아직 프로젝트로 저장되지 않았다
    expect(await page.evaluate((k) => localStorage.getItem(k), KEY_PROJECTS)).toBeNull();

    const otherTab = await context.newPage();
    await otherTab.goto("/");
    await expect(otherTab.locator(".brand-card")).toHaveCount(0);
    await otherTab.goto("/#/names");
    await expect(otherTab.locator(".setup")).toBeVisible();
    await otherTab.close();
  });
});

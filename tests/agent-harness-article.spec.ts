import { test, expect } from "@playwright/test";

const title = "프롬프트에서 하네스로";
const slug = "llm-agent-harness";

test("graduate harness article opens from the course and keeps its direct link", async ({
  page,
}) => {
  await page.goto("./#/blog?topic=ai-masters");
  const sidebar = page.getByRole("navigation", { name: "대학원 과목" });
  await expect(
    sidebar.getByRole("link", { name: "26년 LLM 현황" }),
  ).toBeVisible();
  const articleLink = sidebar.getByRole("link", { name: title, exact: true });
  await articleLink.click();
  await expect(articleLink).toHaveAttribute("aria-current", "page");
  await expect(page).toHaveURL(new RegExp("article=" + slug + "$"));

  await page.reload();
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  await page.goto("./#/blog/" + slug);
  await expect(page).toHaveURL(
    new RegExp("topic=ai-masters&article=" + slug + "$"),
  );
  await expect(articleLink).toHaveAttribute("aria-current", "page");
});

for (const width of [375, 1440]) {
  test(`the harness article displays its full editorial content at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("./#/blog?topic=ai-masters&article=" + slug + "&screen=2");
    const article = page.getByRole("article", { name: title });
    await expect(article.locator(".article-body > section")).toHaveCount(7);
    await expect(
      article.getByRole("navigation", { name: "학습 화면" }),
    ).toHaveCount(0);

    const toc = article.getByRole("navigation", { name: "이 글의 목차" });
    await expect(toc.getByRole("button")).toHaveCount(7);
    await toc
      .getByRole("button", { name: /바이브 코딩으로 만든 화면/ })
      .click();
    await expect(
      article.getByRole("heading", { name: /바이브 코딩으로 만든 화면/ }),
    ).toBeInViewport();
    await expect(article.locator(".lesson-steps h4")).toHaveText([
      "제작",
      "점검",
      "추가 지시 및 수정",
      "재점검",
    ]);
    await expect(article.locator(".article-example").last()).toContainText(
      "테스트 코드를 작성해서 실행해 주세요",
    );

    const images = article.getByRole("img");
    await expect(images).toHaveCount(2);
    for (const image of await images.all()) {
      await expect
        .poll(() =>
          image.evaluate((element: HTMLImageElement) => element.naturalWidth),
        )
        .toBeGreaterThan(0);
      await expect(image).toHaveAttribute("alt", /\S/);
    }
    const references = article.getByRole("navigation", { name: "참고 자료" });
    await expect(
      references.getByRole("link", { name: /AGENTS.md/ }),
    ).toHaveAttribute("href", "https://agents.md/");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}

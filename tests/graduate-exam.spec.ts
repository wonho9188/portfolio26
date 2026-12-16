import { expect, test } from "@playwright/test";
import source from "../src/data/posts-source.json" with { type: "json" };

const slug = "graduate-exam-study-guide";
const post = source.posts.find((item) => item.slug === slug)!;

test("graduation exam study guide includes the four written-answer topics and supplementary scope", () => {
  expect(post.parentSlug).toBe("graduate-exam");
  expect(post.exercises).toHaveLength(13);
  for (const item of post.exercises!.slice(0, 4)) {
    expect(item.answer.replace(/\s/g, "").length).toBeGreaterThanOrEqual(300);
  }
});

for (const width of [375, 1440]) {
  test(`graduation exam is accessible from the graduate sidebar at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("./#/blog?topic=ai-masters");
    const sidebar = page.getByRole("navigation", { name: "대학원 과목" });
    await sidebar.getByRole("link", { name: "졸업시험", exact: true }).click();
    await expect(page).toHaveURL(/article=graduate-exam-study-guide$/);
    const article = page.getByRole("article", { name: post.title, exact: true });
    await expect(article).toBeVisible();
    await expect(article.getByRole("heading", { name: /데브옵스: 오픈북 대비/ })).toBeVisible();
    await expect(article.locator(".exercise-list > li")).toHaveCount(13);
    await expect(article.locator("details[open]")).toHaveCount(0);
    await article.getByRole("navigation", { name: "이 글의 목차" }).getByRole("button", { name: "연습문제", exact: true }).click();
    await article.locator(".exercise-solution summary").first().focus();
    await page.keyboard.press("Enter");
    await expect(article.locator(".exercise-answer").first()).toHaveText(post.exercises![0].answer);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.reload();
    await expect(article).toBeVisible();
    await expect(article.locator("details[open]")).toHaveCount(0);
  });
}

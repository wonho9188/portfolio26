import { test, expect } from "@playwright/test";
import source from "../src/data/posts-source.json" with { type: "json" };

const articles = source.posts.filter(
  (p) => "parentSlug" in p && p.parentSlug === "cloud-and-ai",
);

test("each published cloud course page has five distinct questions and a week prefix", () => {
  expect(articles).toHaveLength(7);
  for (const article of articles) {
    expect(article.title).toMatch(new RegExp(`^${article.seriesOrder}\\. `));
    const exercises = "exercises" in article ? article.exercises : [];
    expect(exercises).toHaveLength(5);
    expect(new Set(exercises.map((e) => e.question)).size).toBe(5);
    for (const e of exercises) {
      expect(e.question.trim()).toBeTruthy();
      expect(e.answer.trim()).toBeTruthy();
      expect(e.explanation.trim()).toBeTruthy();
    }
  }
});

for (const [width, theme] of [
  [375, "dark"],
  [1440, "light"],
] as const) {
  test(`questions are collapsed, keyboard accessible and fit at ${width}px`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(
      (value) => localStorage.setItem("wonho-theme", value),
      theme,
    );
    for (const article of articles) {
      await page.goto(`./#/blog/${article.slug}`);
      const reader = page.getByRole("article", {
        name: article.title,
        exact: true,
      });
      await expect(reader).toBeVisible();
      await expect(
        page
          .getByRole("navigation", { name: "대학원 과목" })
          .getByRole("link", { name: article.title, exact: true }),
      ).toHaveAttribute("aria-current", "page");
      const section = reader.getByRole("region", {
        name: "연습문제",
        exact: true,
      });
      await expect(section.locator("details")).toHaveCount(5);
      await expect(section.locator("details[open]")).toHaveCount(0);
      await reader
        .getByRole("navigation", { name: "이 글의 목차" })
        .getByRole("button", { name: "연습문제", exact: true })
        .click();
      await expect(
        section.getByRole("heading", { name: "연습문제", exact: true }),
      ).toBeInViewport();
      const items = section.locator("li");
      for (const [index, exercise] of article.exercises.entries()) {
        const item = items.nth(index);
        await expect(item.locator(".exercise-question")).toHaveText(
          exercise.question,
        );
        await expect(item.locator(".exercise-answer")).toBeHidden();
        await item.locator("summary").focus();
        await page.keyboard.press("Enter");
        await expect(item.locator(".exercise-answer")).toHaveText(
          exercise.answer,
        );
        await expect(item.locator("details > div")).toContainText(
          exercise.explanation,
        );
      }
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await page.reload();
      await expect(section.locator("details[open]")).toHaveCount(0);
    }
    // Switching the reader to another course must not retain open answers.
    await page.goto("./#/blog/llm-agent-harness");
    await expect(page.locator(".article-exercises")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

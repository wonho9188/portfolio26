import { test, expect } from "@playwright/test";
import source from "../src/data/posts-source.json" with { type: "json" };

test("post identifiers and publication states are consistent", () => {
  expect(new Set(source.posts.map((p) => p.slug)).size).toBe(
    source.posts.length,
  );
  for (const post of source.posts) {
    expect(post.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    expect(post.group).toBeTruthy();
    expect(post.createdAt).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/,
    );
    expect(Number.isFinite(Date.parse(post.createdAt))).toBe(true);
    expect(["draft", "planned", "record"]).toContain(post.status);
    if (post.status !== "planned") {
      expect(post.sections.length).toBeGreaterThan(0);
    }
    if (post.status === "record") {
      expect(
        post.sections.every((section) =>
          section.p.some((text) => text.trim().length > 0),
        ),
      ).toBe(true);
    }
  }
});

test("home assets, banner controls and theme persist", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "WONHO makes it real.",
  );
  await expect(page.locator(".rover-renderer")).toHaveAttribute(
    "data-renderer",
    "three.js",
    { timeout: 30000 },
  );
  await expect(page.locator(".world-discovery-card")).toBeVisible();
  await page.getByRole("button", { name: "움직임 멈춤", exact: true }).click();
  await expect(page.locator(".rover-renderer")).toHaveAttribute(
    "data-motion",
    "paused",
  );
  await page.getByRole("button", { name: "움직임 재생", exact: true }).click();
  await expect(page.locator(".rover-renderer")).toHaveAttribute(
    "data-motion",
    "playing",
  );
  const old = await page.locator("html").getAttribute("data-theme");
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.getByRole("button", { name: /모드로 전환/ }).click();
  const next = old === "dark" ? "light" : "dark";
  await expect(page.locator("html")).toHaveAttribute("data-theme", next);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", next);
  await page.getByRole("link", { name: "Explore my work ↗" }).click();
  await expect(page.locator("h1")).toHaveText("Main Work.");
  await page.goto("./#/about");
  await expect(page.getByAltText("최원호 프로필")).toBeVisible();
  await page.locator("#main-work").scrollIntoViewIfNeeded();
  await expect(page.locator("#main-work")).toBeInViewport();
  for (const picture of await page.locator("img").all()) {
    await picture.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        picture.evaluate((image) => image.complete && image.naturalWidth > 0),
      )
      .toBe(true);
  }
  await page.locator(".site-footer").scrollIntoViewIfNeeded();
  const assets = await page.locator("img").evaluateAll((images) =>
    images
      .filter((i) => !i.closest("[hidden]"))
      .map((i) => ({
        src: i.getAttribute("src"),
        ok: i.complete && i.naturalWidth > 0,
      })),
  );
  expect(assets.filter((i) => !i.ok)).toEqual([]);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.screenshot({ path: "artifacts/about-desktop.png" });
  await page.goto("./");
  await expect(page.locator(".rover-renderer")).toHaveAttribute(
    "data-renderer",
    "three.js",
  );
  await page.screenshot({ path: "artifacts/home-desktop.png" });
  expect(errors).toEqual([]);
});

test("navigation, topic tabs, article, refresh and history work", async ({
  page,
}) => {
  await page.goto("./#/blog");
  await expect(page.getByRole("tab")).toHaveCount(4);
  const designTab = page.getByRole("tab", { name: /^디자인/ });
  const roboticsTab = page.getByRole("tab", { name: /^로보틱스 개념 블록/ });
  await expect(designTab).toHaveAttribute("aria-selected", "true");
  await designTab.press("ArrowRight");
  await expect(roboticsTab).toBeFocused();
  await page.getByRole("link", { name: "ROS 2란?", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ROS 2란?");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ROS 2란?");
  await expect(
    page.getByRole("navigation", { name: "이 글의 목차" }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "다음 화면 →", exact: true }).click();
  await expect(page.locator(".article-body > section > h2")).toHaveText(
    "02 / 세 프로그램의 팀워크",
  );
  await expect(page.locator(".lesson-navigation .meta")).toHaveText("2 / 4");
  await page.getByRole("link", { name: "← 로보틱스 개념 블록 목록" }).click();
  await expect(roboticsTab).toHaveAttribute("aria-selected", "true");
  const mathTab = page.getByRole("tab", { name: /^수학/ });
  await mathTab.click();
  await expect(page).toHaveURL(/#\/blog\?topic=math$/);
  const mathPosts = page.getByRole("tabpanel", { name: /^수학/ });
  await expect(mathPosts.locator(".post-row")).toHaveCount(1);
  await mathPosts.getByRole("link", { name: "수학자의 역사" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("수학자의 역사");
  await expect(page.locator(".article-pagination a")).toHaveCount(1);
  await page.getByRole("link", { name: "← 수학 목록" }).click();
  await expect(mathTab).toHaveAttribute("aria-selected", "true");
  const aiMastersTab = page.getByRole("tab", { name: /^인공지능 대학원\(석사\)/ });
  await aiMastersTab.click();
  await expect(page).toHaveURL(/#\/blog\?topic=ai-masters$/);
  await page.reload();
  await expect(aiMastersTab).toHaveAttribute("aria-selected", "true");
  await page
    .getByRole("navigation", { name: "주 메뉴", exact: true })
    .getByRole("link", { name: "Life & Thoughts" })
    .click();
  await page.getByRole("tab", { name: /^독서/ }).click();
  await expect(
    page.getByRole("heading", { name: "책으로 읽는 세상" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "가짜감정", exact: true }),
  ).toBeVisible();
  for (const [route, heading] of [
    ["about", "About Me."],
    ["work", "Main Work."],
    ["side-work", "Side Work."],
    ["utilities", "Utilities."],
  ]) {
    await page.goto(`./#/${route}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
  }
  await page.getByRole("link", { name: "WONHO 홈" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "WONHO makes it real.",
  );
});

test("removed articles show the not-found screen", async ({ page }) => {
  for (const route of [
    "blog/ros2-interfaces",
    "blog/backtracking-planner",
    "blog/mppi-navigation",
    "blog/editor-state",
    "blog/pyqt-monitoring",
    "blog/design-system",
    "life/how-to-live",
    "life/understanding-others",
    "life/lessons-from-experience",
  ]) {
    await page.goto(`./#/${route}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "찾는 페이지가 없습니다.",
    );
  }
});

test("graduate courses open articles beside the sidebar and preserve direct links", async ({
  page,
}) => {
  await page.goto("./#/blog?topic=ai-masters");
  const sidebar = page.getByRole("navigation", { name: "대학원 과목" });
  const article = page.locator(".graduate-article");
  await expect(sidebar).toBeVisible();
  await expect(
    article.getByRole("heading", { name: "26년 LLM 현황" }),
  ).toBeVisible();
  const sidebarBox = await sidebar.boundingBox();
  const articleBox = await article.boundingBox();
  expect(sidebarBox!.x + sidebarBox!.width).toBeLessThan(articleBox!.x);

  const dataCourse = sidebar.getByRole("link", { name: "데이터분석", exact: true });
  await dataCourse.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(
    /#\/blog\?topic=ai-masters&article=understanding-big-data$/,
  );
  await expect(
    article.getByRole("heading", { name: "2. 빅데이터 이해와 데이터 분석" }),
  ).toBeVisible();
  await expect(dataCourse).toHaveAttribute("aria-current", "true");
  await expect(
    sidebar.getByRole("link", { name: "2. 빅데이터 이해와 데이터 분석", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page.reload();
  await expect(dataCourse).toHaveAttribute("aria-current", "true");
  await page.goBack();
  await expect(
    article.getByRole("heading", { name: "26년 LLM 현황" }),
  ).toBeVisible();

  await page.goto("./#/blog/cloud-and-ai");
  await expect(page).toHaveURL(
    /#\/blog\?topic=ai-masters&article=cloud-computing-concepts$/,
  );
  await expect(
    article.getByRole("heading", { name: "1. 클라우드 컴퓨팅 개념" }),
  ).toBeVisible();
  await page.goto("./#/blog/service-technology-evolution");
  await expect(
    article.getByRole("heading", { name: "서비스 기술 변화" }),
  ).toBeVisible();
  await expect(
    sidebar.getByRole("link", { name: "풀스택서비스구축", exact: true }),
  ).toHaveAttribute("aria-current", "true");

  await page.setViewportSize({ width: 375, height: 700 });
  await dataCourse.click();
  await expect(article).toBeFocused();
  await expect(
    article.getByRole("heading", { name: "2. 빅데이터 이해와 데이터 분석" }),
  ).toBeInViewport();
});

test("graduate course links follow lesson order rather than publication date", async ({ page }) => {
  await page.goto("./#/blog?topic=ai-masters&article=cloud-computing-concepts");
  const sidebar = page.getByRole("navigation", { name: "대학원 과목" });
  const titles = sidebar.locator(".graduate-article-links a > span:first-child");
  const cloudTitles = [
    "1. 클라우드 컴퓨팅 개념",
    "3. 클라우드 컴퓨팅 기술",
    "4. 빅데이터 처리와 클라우드 동향",
    "9. 인공지능과 기계학습의 첫걸음",
    "10. 인공신경망과 CNN",
    "11. 생성 모델과 비지도학습",
    "12. 순서를 기억하고 보상으로 배우는 AI",
  ];
  await expect(titles).toHaveText(cloudTitles);
  await page.setViewportSize({ width: 375, height: 700 });
  await expect(titles).toHaveText(cloudTitles);

  await sidebar.getByRole("link", { name: "LLM및프롬프트엔지니어링", exact: true }).click();
  await expect(titles).toHaveText([
    "26년 LLM 현황",
    "2. 거대 언어 모델(LLM)의 개요",
    "3. LLM의 원리와 구조",
    "4. LLM의 활용방법",
    "5. RAG 개념과 구현",
    "6. 랭체인(LangChain)의 개요 및 주요 모듈",
    "7. 랭체인으로 RAG 구현하기 #1",
    "9. 랭체인으로 RAG 구현하기 #2",
    "10. 프롬프트 엔지니어링의 기초",
    "11. 효과적인 프롬프트 설계하기",
    "12. 고급 프롬프트 엔지니어링",
    "13. 프롬프트 엔지니어링 실습과 피드백",
    "프롬프트에서 하네스로",
    "기말고사 대비 · 출제 범위와 서술형 답안",
  ]);
});

test("Philosophy and Personal Thoughts open their respective articles", async ({
  page,
}) => {
  const title = "괴로움과 행복의 윤회";
  const personalArticles = [
    "다양한 감정",
    "AI 시대에는 뭘 위해 노력해야 할까?",
  ];
  await page.goto("./#/life");
  const philosophy = page.getByRole("tab", { name: /^철학/ });
  await philosophy.click();
  await expect(page).toHaveURL(/#\/life\?topic=thoughts$/);
  const posts = page.getByRole("tabpanel", { name: /^철학/ });
  await expect(
    posts.getByRole("link", { name: title, exact: true }),
  ).toHaveCount(0);
  for (const name of personalArticles) {
    await expect(posts.getByRole("link", { name, exact: true })).toHaveCount(0);
  }
  await posts.getByRole("link", { name: "불교 철학", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("불교 철학");
  await page
    .getByRole("navigation", { name: "불교 철학 글 목록" })
    .getByRole("link", { name: title, exact: true })
    .click();
  await expect(page).toHaveURL(/#\/life\/cycle-of-suffering-and-happiness$/);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await page.getByRole("link", { name: "← 불교 철학", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("불교 철학");
  await page.locator(".article-header .breadcrumbs a").click();
  await expect(philosophy).toHaveAttribute("aria-selected", "true");

  const personalThoughts = page.getByRole("tab", { name: /^나의 생각/ });
  await personalThoughts.click();
  await expect(page).toHaveURL(/#\/life\?topic=personal-thoughts$/);
  const personalPosts = page.getByRole("tabpanel", { name: /^나의 생각/ });
  const latestFirst = source.posts
    .filter((post) => post.group === "personal-thoughts")
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  await expect(personalPosts.locator(".post-row h3")).toHaveText(
    latestFirst.map((post) => post.title),
  );
  await expect(personalPosts.locator(".post-row time")).toHaveText(
    latestFirst.map((post) => post.createdAt.slice(0, 10).replaceAll("-", ".")),
  );
  await expect(
    personalPosts.getByRole("link", { name: "불교 철학", exact: true }),
  ).toHaveCount(0);
  for (const name of personalArticles) {
    await personalPosts.getByRole("link", { name, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    await page.locator(".article-header .breadcrumbs a").click();
    await expect(personalThoughts).toHaveAttribute("aria-selected", "true");
  }
});

test("posts without a contents list use a full reading column on desktop", async ({
  page,
}) => {
  const slug = "when-anxiety-rises";
  const post = source.posts.find((item) => item.slug === slug)!;
  await page.goto(`./#/life/${slug}`);
  const paragraphs = page.locator(".article-body > section > p");
  const sourceParagraphs = post.sections[0].p;
  await expect(paragraphs).toHaveText(sourceParagraphs);
  await page.evaluate(() => document.fonts.ready);
  const lines = await paragraphs.evaluateAll((nodes) =>
    nodes.map((paragraph) =>
      Math.round(
        paragraph.getBoundingClientRect().height /
          parseFloat(getComputedStyle(paragraph).lineHeight),
      ),
    ),
  );
  expect(lines).toEqual(
    sourceParagraphs.map((paragraph) => paragraph.split("\n").length),
  );
});

for (const width of [320, 375, 768, 1200, 1440]) {
  test(`all pages fit ${width}px without cut titles`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of [
      "",
      "about",
      "work",
      "work/product",
      "work/arms",
      "work/education",
      "side-work/shopee",
      "side-work/asan-hero",
      "side-work",
      "utilities",
      "blog",
      "blog?topic=robotics-concept-blocks",
      "blog?topic=ai-masters",
      "life?topic=reading",
      "blog/ros2-concept-block",
      "blog/moveit-concept-block",
      "blog/moveit-concept-block?screen=2",
      "blog/moveit-concept-block?screen=3",
      "blog/moveit-concept-block?screen=4",
      "blog/moveit-concept-block?screen=5",
      "blog/moveit-concept-block?screen=6",
      "blog/moveit-concept-block?screen=7",
      "blog/moveit-concept-block?screen=8",
      "life/choir-accompanist",
    ]) {
      await page.goto(`./#/${route}`);
      await page.locator("h1").waitFor();
      await page.evaluate(() => document.fonts.ready);
      const layout = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
        width: innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        cutTitles: [...document.querySelectorAll("h1,h2,h3,h4")]
          .filter(
            (n) =>
              n.scrollWidth > n.clientWidth + 2 ||
              n.scrollHeight > n.clientHeight + 2,
          )
          .map((n) => n.textContent),
      }));
      expect(layout, `${route || "home"} at ${width}`).toEqual({
        overflow: false,
        width,
        scrollWidth: width,
        cutTitles: [],
      });
    }
  });
}

test("mobile menu restores focus and supports page navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 850 });
  await page.goto("./");
  const menu = page.getByRole("button", { name: "메뉴", exact: true });
  await menu.click();
  await expect(
    page
      .getByRole("navigation", { name: "접힌 주 메뉴" })
      .getByRole("link")
      .first(),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await menu.click();
  await page
    .getByRole("navigation", { name: "접힌 주 메뉴" })
    .getByRole("link", { name: "Tech Blog" })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Tech Blog.",
  );
  await expect(page.locator("#compact-menu")).toBeHidden();
  await page.goto("./");
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "artifacts/home-mobile.png", fullPage: true });
});

test("reduced motion starts with a paused surface", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await expect(
    page.getByRole("button", { name: /움직임 재생|모션 줄이기 적용/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".rover-renderer")).toHaveAttribute(
    "data-motion",
    "paused",
    { timeout: 30000 },
  );
});

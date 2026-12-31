import { expect, Page, test } from "@playwright/test";

import { changelogMarkdown, scenarios } from "../fixtures/api/season2030";

const scenario = scenarios.afterRound1;

const responses: Record<string, unknown> = {
  "/api/me": { user: null },
  "/api/2030/driverstandings/": scenario.drivers,
  "/api/2030/constructorstandings/": scenario.constructors,
  "/api/2030/races/": scenario.schedule,
};

/** Only the dev server's own files get through; the rest is faked or blocked. */
async function mockNetwork(page: Page, origin: string) {
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === "/changelog.md") {
      return route.fulfill({ body: changelogMarkdown });
    }
    if (!url.pathname.startsWith("/api/")) return route.continue();
    const json = responses[url.pathname];
    return json ? route.fulfill({ json }) : route.fulfill({ status: 404 });
  });
}

test("open the sign-in dialog, simulate a race and reorder it by dragging", async ({
  page,
  baseURL,
}) => {
  await page.clock.setFixedTime(scenario.now);
  await mockNetwork(page, baseURL!);
  await page.goto("/");

  const drivers = page
    .getByRole("table")
    .filter({ hasText: "George Russell" })
    .getByRole("row")
    .filter({ has: page.getByRole("cell") });
  await expect(drivers).toHaveText([/Russell.*25/, /Leclerc.*18/, /15/, /12/]);

  // Before the drag: dnd-kit swallows clicks for 50 ms after a drop.
  await page.getByRole("button", { name: "Sign in" }).click();
  const dialog = page.getByRole("dialog", { name: "Sign in" });
  await expect(dialog).toBeVisible();
  // Only showModal() makes a dialog match :modal.
  await expect(page.locator("dialog:modal")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  // The Sprint pays 8, 7, 6, 5 in the order of the standings.
  await page.getByRole("button", { name: /Add next race/ }).click();
  await expect(drivers).toHaveText([/Russell.*33/, /Leclerc.*25/, /21/, /17/]);

  // Bottas from last to first: 12 + 8 puts him level with Antonelli's 15 + 5.
  const results = page.locator('[aria-roledescription="sortable"]');
  await results
    .filter({ hasText: "Bottas" })
    .dragTo(results.filter({ hasText: "Russell" }), { steps: 10 });
  await expect(results).toHaveText([
    /Bottas/,
    /Russell/,
    /Leclerc/,
    /Antonelli/,
  ]);
  await expect(drivers).toHaveText([/Russell.*32/, /Leclerc.*24/, /20/, /20/]);
});

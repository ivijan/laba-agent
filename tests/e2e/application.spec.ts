import { expect, test } from "@playwright/test";

test.describe("Strona główna", () => {
  test("pokazuje ofertę pomocy i prowadzi do prezentacji", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1, name: /Wybierz grę, która pasuje/ })).toBeVisible();
    await expect(page.getByRole("link", { name: "Zacznij za darmo" }).first()).toHaveAttribute("href", /login/);
    await page.getByRole("link", { name: "Prezentacja" }).click();

    await expect(page).toHaveURL(/\/prezentacja$/);
    await expect(page.getByRole("heading", { level: 1, name: "Doradca sklepu z grami" })).toBeVisible();
  });

  test("pozwala rozwinąć odpowiedź w FAQ", async ({ page }) => {
    await page.goto("/");
    const question = page.locator("summary").filter({ hasText: "Czy muszę coś instalować?" });

    await question.click();

    await expect(page.getByText("Nie. Otwórz stronę w przeglądarce i załóż konto, żeby korzystać z czatu.")).toBeVisible();
  });

  test("przełącza i zapamiętuje motyw", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    const toggle = page.getByRole("button", { name: "Przełącz jasny lub ciemny motyw" });

    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect.poll(() => page.evaluate(() => localStorage.getItem("doradca-sklepu-theme"))).toBe("dark");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });
});

test.describe("Prezentacja", () => {
  test("pokazuje opis aplikacji, narzędzia, limity i sekcję sprawdzania", async ({ page }) => {
    await page.goto("/prezentacja");

    await expect(page.getByRole("heading", { name: "Pomoc w wyborze i codziennych zadaniach" })).toBeVisible();
    await expect(page.getByText(/kalendarz świąt, Wikipedia, zegar i tworzenie obrazów/)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Kontrola po stronie serwera" })).toBeVisible();
    await expect(page.getByText("50 wywołań na godzinę", { exact: false })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Co można odtworzyć i sprawdzić" })).toBeVisible();
  });

  test("link powrotu otwiera stronę główną", async ({ page }) => {
    await page.goto("/prezentacja");
    await page.getByRole("link", { name: /Przejdź do aplikacji/ }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("heading", { level: 1, name: /Wybierz grę/ })).toBeVisible();
  });

  test("nie powoduje poziomego przewijania na telefonie", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/prezentacja");

    const widths = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(widths.content).toBeLessThanOrEqual(widths.viewport);
    await expect(page.getByRole("heading", { level: 1, name: "Doradca sklepu z grami" })).toBeVisible();
  });
});

test.describe("Logowanie", () => {
  test("pokazuje formularz logowania z dostępnymi etykietami", async ({ page }) => {
    await page.goto("/login");

    await expect(page.getByRole("tab", { name: "Zaloguj się" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByLabel("E-mail")).toHaveAttribute("type", "email");
    await expect(page.getByLabel("Hasło")).toHaveAttribute("type", "password");
    await expect(page.getByRole("button", { name: "Zaloguj przez Google" })).toBeVisible();
  });

  test("przełącza formularz na rejestrację", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("tab", { name: "Załóż konto" }).click();

    await expect(page.getByRole("tab", { name: "Załóż konto" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("button", { name: "Załóż konto" })).toBeVisible();
    await expect(page.getByLabel("Hasło")).toHaveAttribute("autocomplete", "new-password");
  });

  test("pokazuje walidację dla hasła krótszego niż 8 znaków", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("E-mail").fill("test@example.com");
    await page.getByLabel("Hasło").fill("krótkie");
    await page.getByRole("button", { name: "Zaloguj się" }).click();

    await expect(page.locator("p.error[role='alert']")).toHaveText("Hasło musi mieć co najmniej 8 znaków.");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("obsługuje anulowany powrót z logowania Google", async ({ page }) => {
    await page.goto("/login?error=google");

    await expect(page.locator("p.error[role='alert']")).toHaveText("Logowanie przez Google zostało anulowane albo się nie powiodło. Spróbuj ponownie.");
  });
});

test.describe("Ochrona dostępu", () => {
  for (const path of ["/profile", "/history", "/dashboard", "/misje", "/briefings", "/email-triage"]) {
    test(`${path} przekierowuje niezalogowaną osobę do logowania`, async ({ page }) => {
      await page.goto(path);

      await expect(page).toHaveURL(/\/login(?:\?.*)?$/);
      await expect(page.getByRole("heading", { name: "Doradca sklepu z grami" })).toBeVisible();
    });
  }

  test("API rozmów, profilu i misji odrzuca niezalogowane żądania", async ({ request }) => {
    const responses = await Promise.all([
      request.get("/api/conversations"),
      request.get("/api/profile"),
      request.get("/api/misje"),
    ]);

    for (const response of responses) {
      expect(response.status()).toBe(401);
      await expect(response.json()).resolves.toMatchObject({ error: "Wymagane zalogowanie." });
    }
  });

  test("API agenta i panelu odrzuca niezalogowane żądania", async ({ request }) => {
    const responses = await Promise.all([
      request.post("/api/agent", { data: {} }),
      request.post("/api/dashboard", { data: {} }),
    ]);

    for (const response of responses) {
      expect(response.status()).toBe(401);
      await expect(response.json()).resolves.toMatchObject({ error: "Wymagane zalogowanie." });
    }
  });
});

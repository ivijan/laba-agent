import { expect, test, type Page, type Route } from "@playwright/test";

const email = process.env.PLAYWRIGHT_TEST_EMAIL;
const password = process.env.PLAYWRIGHT_TEST_PASSWORD;
const answerText = "Mockowana odpowiedź testowa: sprawdźmy, co pasuje do Twojej platformy.";

type AgentRequest = { mode?: string; conversationId?: string; text?: string; messages?: unknown[] };
type ChatMocks = {
  agentRequests: AgentRequest[];
  imageRequests: Array<{ prompt?: string }>;
  conversationCreates: number;
};

function ssePart(part: Record<string, unknown>) {
  return `data: ${JSON.stringify(part)}\n\n`;
}

async function mockChatApi(page: Page): Promise<ChatMocks> {
  const mocks: ChatMocks = { agentRequests: [], imageRequests: [], conversationCreates: 0 };

  await page.route("**/api/conversations**", async (route: Route) => {
    const request = route.request();
    const url = new URL(request.url());

    if (request.method() === "GET" && url.searchParams.has("id")) {
      const id = url.searchParams.get("id")!;
      await route.fulfill({ json: { conversation: { id, title: "Rozmowa testowa" }, messages: [] } });
      return;
    }
    if (request.method() === "GET") {
      await route.fulfill({ json: { conversations: [] } });
      return;
    }
    if (request.method() === "POST") {
      mocks.conversationCreates += 1;
      await route.fulfill({
        json: { conversation: { id: `playwright-conversation-${mocks.conversationCreates}`, title: "Rozmowa testowa" } },
      });
      return;
    }
    await route.continue();
  });

  await page.route("**/api/profile", async (route: Route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({ json: { profile: { name: "Gracz testowy", preferences: { platforma: "PlayStation" } } } });
      return;
    }
    await route.continue();
  });

  await page.route("**/api/agent", async (route: Route) => {
    const request = route.request().postDataJSON() as AgentRequest;
    mocks.agentRequests.push(request);

    if (request.mode === "analyze") {
      await route.fulfill({
        json: {
          category: "Dobór gry",
          priority: "normalny",
          draft: "Sprawdzę gry pasujące do wskazanej platformy.",
          needs_review: false,
        },
      });
      return;
    }

    const textId = "playwright-text-1";
    const body = [
      ssePart({ type: "start", messageId: "playwright-assistant-1" }),
      ssePart({ type: "text-start", id: textId }),
      ssePart({ type: "text-delta", id: textId, delta: answerText }),
      ssePart({ type: "text-end", id: textId }),
      ssePart({ type: "finish" }),
      "data: [DONE]\n\n",
    ].join("");
    await route.fulfill({
      status: 200,
      contentType: "text/event-stream; charset=utf-8",
      headers: { "x-vercel-ai-ui-message-stream": "v1", "cache-control": "no-cache" },
      body,
    });
  });

  await page.route("**/api/image", async (route: Route) => {
    const request = route.request().postDataJSON() as { prompt?: string };
    mocks.imageRequests.push(request);
    await route.fulfill({
      json: {
        image: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0y8AAAAASUVORK5CYII=",
        model: "playwright-mock",
      },
    });
  });

  return mocks;
}

async function signIn(page: Page) {
  await page.goto(`/login?next=${encodeURIComponent("/?example=1")}`);
  await page.getByLabel("E-mail").fill(email!);
  await page.getByLabel("Hasło").fill(password!);
  await page.getByRole("button", { name: "Zaloguj się", exact: true }).click();
  await expect(page).toHaveURL(/\/(?:\?example=1)?$/, { timeout: 30_000 });
  await expect(page.locator(".chat")).toBeVisible();
  await expect(page.getByText("Wczytuję rozmowę…")).toHaveCount(0);
}

test.describe("Chat po zalogowaniu @authenticated", () => {
  let mocks: ChatMocks;
  test.skip(!email || !password, "Ustaw PLAYWRIGHT_TEST_EMAIL i PLAYWRIGHT_TEST_PASSWORD dla dedykowanego konta testowego.");

  test.beforeEach(async ({ page }) => {
    mocks = await mockChatApi(page);
    await signIn(page);
  });

  test("ładuje konto, profil testowy i powitanie chatbota", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1, name: "Sklep z grami" })).toBeVisible();
    await expect(page.getByText("Cześć, Gracz testowy! Miło Cię widzieć. W czym mogę pomóc przy wyborze gry?", { exact: true })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Wiadomość" })).toBeEnabled();
  });

  test("kliknięcie przykładowego pytania wstawia je do pola wiadomości", async ({ page }) => {
    const example = page.getByRole("button", { name: /Szukam gry na PlayStation dla dwóch osób/ });

    await expect(example).toBeVisible();
    await example.click();

    await expect(page.getByRole("textbox", { name: "Wiadomość" })).toHaveValue(/Szukam gry na PlayStation dla dwóch osób/);
  });

  test("wysyła wiadomość, tworzy rozmowę i pokazuje odpowiedź agenta", async ({ page }) => {
    const message = "Szukam gry przygodowej na PlayStation dla dwóch osób.";
    await page.getByRole("textbox", { name: "Wiadomość" }).fill(message);
    await page.getByRole("button", { name: "Wyślij" }).click();

    await expect(page.getByText(answerText, { exact: true })).toBeVisible();
    expect(mocks.conversationCreates).toBe(1);
    expect(mocks.agentRequests).toHaveLength(1);
    expect(mocks.agentRequests[0].mode).toBe("chat");
    expect(mocks.agentRequests[0].conversationId).toBe("playwright-conversation-1");
    expect(JSON.stringify(mocks.agentRequests[0].messages)).toContain(message);
  });

  test("rozpoczyna nową rozmowę i czyści poprzednie wiadomości", async ({ page }) => {
    const message = "Wiadomość tylko w pierwszej rozmowie.";
    await page.getByRole("textbox", { name: "Wiadomość" }).fill(message);
    await page.getByRole("button", { name: "Wyślij" }).click();
    await expect(page.getByText(answerText, { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Nowa rozmowa" }).click();

    await expect(page.getByText(message, { exact: true })).toHaveCount(0);
    await expect(page.getByText(answerText, { exact: true })).toHaveCount(0);
    expect(mocks.conversationCreates).toBe(2);
  });

  test("uruchamia analizę JSON dla tekstu wpisanego w pole chat", async ({ page }) => {
    const message = "Porównaj dwie edycje gry i przygotuj krótką rekomendację.";
    await page.getByRole("textbox", { name: "Wiadomość" }).fill(message);
    await page.getByRole("button", { name: "Analiza JSON" }).click();

    await expect(page.getByRole("heading", { name: "Analiza wiadomości" })).toBeVisible();
    await expect(page.getByText("Dobór gry", { exact: true })).toBeVisible();
    await expect(page.getByText("Sprawdzę gry pasujące do wskazanej platformy.", { exact: true })).toBeVisible();
    expect(mocks.agentRequests.at(-1)).toMatchObject({ mode: "analyze", text: message });
  });

  test("tworzy obraz na podstawie wpisanego opisu", async ({ page }) => {
    const prompt = "Fantastyczna wyspa o zachodzie słońca";
    await page.getByRole("textbox", { name: "Wiadomość" }).fill(prompt);
    await page.getByRole("button", { name: "Wygeneruj obraz" }).click();

    await expect(page.getByText(`Obraz: ${prompt}`, { exact: true })).toBeVisible();
    await expect(page.getByRole("img", { name: "Wygenerowany obraz" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Pobierz" })).toBeVisible();
    expect(mocks.imageRequests).toEqual([{ prompt }]);
  });

  test("pozwala dodać zdjęcie i odrzuca plik, który zdjęciem nie jest", async ({ page }) => {
    const file = page.getByLabel("Zdjęcie");
    await file.setInputFiles({ name: "notatka.txt", mimeType: "text/plain", buffer: Buffer.from("to nie jest obraz") });
    await expect(page.getByText("Ten plik nie jest zdjęciem. Dodaj plik jpg, png albo webp.", { exact: true })).toBeVisible();

    await file.setInputFiles({
      name: "test.png",
      mimeType: "image/png",
      buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0y8AAAAASUVORK5CYII=", "base64"),
    });
    await expect(page.getByRole("img", { name: "Wybrane zdjęcie" })).toBeVisible();
    await expect(page.getByText("test.png", { exact: true })).toBeVisible();
  });

  test("menu chat pokazuje linki do historii, misji, briefingu i profilu", async ({ page }) => {
    await page.locator("details.chat-nav-menu > summary[aria-label='Otwórz menu nawigacji']").click();

    const navigation = page.getByRole("navigation", { name: "Nawigacja" });
    await expect(navigation.getByRole("link", { name: "Historia" })).toBeVisible();
    await expect(navigation.getByRole("link", { name: "Misje" })).toBeVisible();
    await expect(navigation.getByRole("link", { name: "Briefingi" })).toBeVisible();
    await expect(navigation.getByRole("link", { name: "Profil" })).toBeVisible();
  });
});

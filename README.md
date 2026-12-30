# Doradca sklepu z grami

Aplikacja pomaga dobrać grę lub akcesorium do platformy, wyjaśnia różnice między edycjami i odpowiada na pytania o ofertę na podstawie dostępnej bazy wiedzy.

## Uruchomienie lokalne

1. Zainstaluj Node.js zgodny z Next.js 16.
2. Uruchom `npm ci`.
3. Skopiuj `.env.example` do `.env.local` i uzupełnij wartości lokalnie. Nie dodawaj `.env.local` do repozytorium. Klucz `SUPABASE_SECRET_KEY` jest wyłącznie po stronie serwera.
4. Przygotuj schemat Supabase. `baza.sql` opisuje tabele pomocnicze, ale nie pełny schemat rozmów, profili, misji i dokumentów wiedzy — przed odtworzeniem sprawdź migracje używane przez aktualną bazę.
5. Uruchom `npm run dev` i otwórz `http://localhost:3000`.

## Kontrola przed przekazaniem

```bash
npm run build
npm run usage-limit:test
npm run daily-limit:test
npm run email-triage-sort:test
npm run email-triage-split:test
```

W Windows PowerShell można użyć `npm.cmd`.

## Dokumentacja przekazania

- [`PRZEKAZANIE_PROJEKTU.md`](./PRZEKAZANIE_PROJEKTU.md) — architektura, funkcje, granice bezpieczeństwa, testy i lista przed prezentacją.
- Publiczna prezentacja produktu: `/prezentacja`.

## Najważniejsze pliki

- `lib/product.ts` — nazwa produktu, hasło, przykład i ścieżki do logowania.
- `lib/persona.ts` — zasady odpowiedzi agenta.
- `lib/tools.ts` — narzędzia, pamięć profilu, notatki i wyszukiwanie RAG.
- `lib/model.ts` — połączenie z OpenRouter i identyfikatory modeli.
- `app/api/agent/route.ts` — uwierzytelniony proces rozmowy, kontrola limitów i zapis odpowiedzi.
- `lib/auth.ts`, `proxy.ts`, `lib/supabase/` — sesja i połączenia z Supabase.
- `lib/usage-limit.ts` — liczenie limitów i rejestrowanie użycia.
- `baza.sql` — część schematu Supabase; nie jest kompletną migracją całej aplikacji.

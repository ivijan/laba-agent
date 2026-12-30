# Przekazanie projektu końcowego

## 1. Karta projektu

- **Nazwa:** Doradca sklepu z grami
- **Misja produktu:** pomóc dobrać grę lub akcesorium do platformy i preferencji gracza, wyjaśnić różnice między grami i edycjami oraz odpowiadać o ofercie na podstawie dostępnych dokumentów.
- **Odbiorca:** osoba, która nie wie, co wybrać, czy gra zadziała na jej platformie albo gdzie znaleźć pewne informacje o ofercie.
- **Granica odpowiedzialności:** agent ma nie wymyślać cen, dostępności ani zasad sklepu. Gdy baza nie ma odpowiedzi, powinien powiedzieć to wprost.
- **Demo:** publiczna strona prezentacji jest pod ścieżką `/prezentacja`; demo aplikacji zaczyna się pod `/`. Do oddania dopisz pełny adres wdrożenia w karcie kursu.
- **Przykładowe pytanie:** „Szukam gry na PlayStation dla dwóch osób. Wolimy wspólną przygodę — co możesz polecić?”

## 2. Jak przebiega rozmowa

Główna ścieżka znajduje się w `app/api/agent/route.ts`:

1. Serwer weryfikuje sesję przez `getAuthenticatedContext()` i sprawdza blokadę konta.
2. Przed modelem zapisuje próbę i sprawdza limit godzinny oraz dzienny.
3. Waliduje wiadomość, sprawdza rozmowę dla bieżącego konta i pobiera historię oraz profil.
4. Tworzy zestaw narzędzi użytkownika i uruchamia model z instrukcjami z `lib/persona.ts`.
5. Model może w kilku krokach wywołać narzędzie, przeczytać wynik i dopiero potem odpowiedzieć.
6. Serwer kontroluje odpowiedź, zapisuje wiadomości i dopisuje model oraz tokeny do rejestru użycia.

Konfiguracja modelu jest w `lib/model.ts`, charakter agenta w `lib/persona.ts`, a funkcje narzędzi w `lib/tools.ts`.

## 3. Narzędzia, pamięć i RAG

- **Narzędzia:** wyszukiwanie w internecie, kalkulator, czas, pogoda, mapa, waluty, święta, Wikipedia, generowanie obrazu, wyszukiwanie w bazie wiedzy, notatki i zapis profilu.
- **Pamięć profilu:** główny endpoint przekazuje modelowi profil użytkownika; narzędzie `zapiszProfil` może dopisać nieszkodliwe fakty o użytkowniku pochodzące z jego własnej wypowiedzi.
- **Notatki:** implementacja `createNotesTool()` zapisuje i odczytuje rekordy tabeli `notes`, które mają `user_id` oraz politykę RLS właściciela. Instrukcja agenta jest już zgodna z kodem: notatki są trwałe i przypisane do konta.
- **RAG:** `searchKnowledgeForTriage()` tworzy embedding pytania, wywołuje `match_chunks`, pobiera maksymalnie trzy fragmenty, odrzuca podobieństwo poniżej `0.4` i pobiera tytuły dokumentów. Instrukcje wymagają użycia tego źródła przy pytaniach o ofertę.
- **Misje w menu:** `lib/missions.ts` definiuje raport, porównanie trzech firm lub produktów oraz notatkę ze spotkania. Misja doboru gry jest realizowana przez główny czat; nie ma osobnego szablonu doboru gry na stronie `/misje`.

## 4. Logowanie, izolacja i limity

- Strony użytkownika i endpointy sprawdzają konto po stronie serwera. Wyjątki automatyczne używają sekretu z nagłówka `Authorization`.
- Główny endpoint agenta używa Supabase Auth przed dostępem do modelu. Zapytanie rozmowy sprawdza jednocześnie jej identyfikator i `user_id`.
- Panel administratora sprawdza e-mail z `ADMIN_EMAILS` po stronie serwera. Połączenia serwisowe Supabase są oznaczone `server-only`.
- Domyślne limity z `lib/usage-limit.ts`: **50 wywołań na godzinę** i **10 000 tokenów dziennie na konto**. Można je ustawić przez `RATE_LIMIT_PER_HOUR` i `DAILY_TOKEN_LIMIT`. Dzień kończy się o północy `Europe/Warsaw`.
- `lib/tools.ts` ustawia do 6 kroków modelu, do 16 wywołań narzędzi, do 60 sekund na zadanie i do 50 sekund na pojedyncze narzędzie.
- `api_usage` zapisuje endpoint, model, tokeny wejściowe i wyjściowe. Panel szacuje koszt na podstawie stawek zapisanych w `lib/admin-pricing.ts`; nie jest to rachunek dostawcy.
- `security_events` zapisuje typ zdarzenia i krótki powód; nie służy do przechowywania treści rozmów.

### Diagram i plik SQL

`baza.sql` w repozytorium tworzy `briefings`, `notes`, `api_usage` i `security_events`. Włącza RLS dla tych tabel; polityka właściciela jest jawnie zdefiniowana dla `notes`, a tabele administracyjne mają uprawnienia `service_role`.

Na podstawie dostarczonego diagramu pozostałe tabele i kolumny to:

| Tabela | Kolumny pokazane na diagramie |
|---|---|
| `conversations` | `id int8`, `created_at timestamptz`, `title text`, `user_id uuid` |
| `messages` | `id int8`, `created_at timestamptz`, `conversation_id int8`, `role text`, `content text`, `user_id uuid` |
| `user_profiles` | `id int8`, `created_at timestamptz`, `name text`, `preferences jsonb`, `user_id uuid` |
| `documents` | `id int8`, `title text`, `created_at timestamptz`, `user_id uuid` |
| `chunks` | `id int8`, `document_id int8`, `chunk_index int4`, `content text`, `embedding vector`, `user_id uuid` |
| `mission_runs` | `id int8`, `created_at timestamptz`, `user_id uuid`, `mission text`, `input text`, `result text` |

Diagram pokazuje relacje `messages.conversation_id → conversations.id`, `chunks.document_id → documents.id` oraz przypisania `user_id` do `auth.users.id` dla rozmów, wiadomości, profili, misji, notatek, użycia i zdarzeń bezpieczeństwa.

Diagram nie pokazuje definicji domyślnych wartości, ograniczeń, indeksów, polityk RLS ani treści funkcji `match_chunks`. Jest to ważne, bo zapisy wiadomości, profilu i misji w kodzie pomijają `user_id` i mogą polegać na wartości domyślnej lub triggerze. Przed pełnym przekazaniem trzeba dołączyć eksport SQL struktury z Supabase i sprawdzić te ustawienia oraz RLS tabel użytkowników, rozmów, misji i RAG.

## 5. Odtworzenie projektu

1. Zainstaluj Node.js zgodny z Next.js 16 i uruchom `npm ci`.
2. Skopiuj `.env.example` do `.env.local` i uzupełnij wartości z paneli dostawców. `.env.local` jest ignorowany przez Git. Nie przekazuj jego wartości na czacie ani w repozytorium.
3. W Supabase przygotuj **pełny** schemat aplikacji oraz sprawdź RLS; użyj `baza.sql` razem z eksportem SQL struktury uzupełniającym brakujące definicje.
4. Uruchom `npm run dev`. Build produkcyjny: `npm run build`, a po nim `npm run start`.
5. Wdrożenie używa konfiguracji Vercel z `vercel.json`; zaplanowany cron wskazuje `/api/cron/morning` o `05:00 UTC`.

### Nazwy zmiennych używanych przez aplikację

W repozytorium występują: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `OPENROUTER_BRIEFING_MODEL`, `OPENROUTER_EMBEDDING_MODEL`, `ADMIN_EMAILS`, `RATE_LIMIT_PER_HOUR`, `DAILY_TOKEN_LIMIT`, `CRON_SECRET`, `WEBHOOK_SECRET` i `NEXT_PUBLIC_SITE_URL`. Skrypt testowy briefingu używa też `APP_URL`.

`.env.example` pokazuje nazwy zmiennych, bez sekretów. `OPENROUTER_EMBEDDING_MODEL` jest potrzebny do wyszukiwania RAG. Sekret Supabase nie może mieć prefiksu `NEXT_PUBLIC_`.

## 6. Testy i ograniczenia dowodów

Uruchomione lokalnie:

- `npm run build` — kompilacja produkcyjna przechodzi.
- `npm run usage-limit:test` — sprawdza limit godzinny, odrębne konta, filtr wejścia/wyjścia i zmianę dnia w Warszawie.
- `npm run daily-limit:test` — sprawdza dzienny limit tokenów i granicę dnia.
- `npm run email-triage-sort:test` — sprawdza sortowanie wyników.
- `npm run email-triage-split:test` — sprawdza dzielenie listy wiadomości.

Te skrypty są testami lokalnych funkcji. Nie potwierdzają działania prawdziwego modelu, RAG na produkcyjnej bazie, kont administratora ani aktualnego wdrożenia online. Przed prezentacją trzeba ręcznie przejść scenariusz na działającym wdrożeniu i sprawdzić Supabase.

## 7. Karta wzajemnego feedbacku

Poproś każdą osobę o odpowiedź na te same pytania. Nie wpisuj przykładowych odpowiedzi jako zebranych opinii.

| Osoba | Co było niejasne? | Co próbowała zrobić, ale się nie udało? | Co poprawię? |
|---|---|---|---|
| 1 |  |  |  |
| 2 |  |  |  |
| 3 |  |  |  |
| 4 |  |  |  |
| 5 |  |  |  |

### Przykład poprawki, którą już wykonano

Po zgłoszeniu słabego kontrastu zakładki logowania przy najechaniu ustawiono dla niej kolor tekstu kontrastujący z turkusowym tłem. Zmiana została sprawdzona przez `npm run build`; wdrożenia tej poprawki nie potwierdzono z poziomu repozytorium.

## 8. Plan prezentacji na 5 minut

1. **Demo na żywo:** otworzyć stronę produktu, zalogować się i zadać przykładowe pytanie o grę dla dwóch osób.
2. **Najciekawsza funkcja:** pokazać, jak agent łączy historię i profil, narzędzia oraz wyszukiwanie fragmentów bazy wiedzy; wyjaśnić, że braki danych komunikuje wprost.
3. **Własny scenariusz i wnioski:** porównać kilka gier do konkretnej platformy i preferencji; omówić limity, RLS, wyniki testów oraz to, czego diagram nie potwierdza o konfiguracji bazy.

## 9. Lista przed oddaniem

- [ ] Dopisać pełny publiczny adres demo i sprawdzić go w oknie prywatnym.
- [ ] Dołączyć komplet migracji/schema Supabase i ręcznie sprawdzić RLS dla tabel użytkowników, rozmów, misji i RAG.
- [ ] Zebrać pięć rzeczywistych kart feedbacku.
- [ ] Wykonać poprawkę po feedbacku, powtórzyć pasujące testy i potwierdzić wdrożenie.
- [ ] Przećwiczyć pięciominutową prezentację.

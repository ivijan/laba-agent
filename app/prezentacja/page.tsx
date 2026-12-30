import type { Metadata } from "next";
import Link from "next/link";
import { PRODUCT_EXAMPLE_QUESTION, PRODUCT_LOGIN_URL, PRODUCT_NAME, PRODUCT_TAGLINE } from "@/lib/product";

export const metadata: Metadata = {
  title: `Prezentacja projektu — ${PRODUCT_NAME}`,
  description: "Jak działa Doradca sklepu z grami: misja, narzędzia, pamięć, baza wiedzy, bezpieczeństwo i testy.",
};

const capabilities = [
  { number: "01", title: "Dobór gry", text: "Uwzględnia platformę i preferencje gracza, a przy braku danych mówi o tym wprost." },
  { number: "02", title: "Różnice między edycjami", text: "Porządkuje informacje o grach i ich edycjach, nie dopisując niepotwierdzonych szczegółów." },
  { number: "03", title: "Odpowiedzi z bazy wiedzy", text: "Wyszukuje pasujące fragmenty dokumentów oferty i wskazuje źródło odpowiedzi." },
];

const steps = [
  { number: "1", title: "Sesja i limity", text: "Serwer sprawdza konto, limity użycia i czy rozmowa należy do zalogowanej osoby." },
  { number: "2", title: "Kontekst i narzędzia", text: "Agent dostaje historię rozmowy, dozwolone informacje z profilu oraz narzędzia potrzebne do zadania." },
  { number: "3", title: "RAG i odpowiedź", text: "Przy pytaniu o ofertę tworzy embedding, pobiera do trzech pasujących fragmentów i odpowiada na ich podstawie." },
  { number: "4", title: "Kontrola i zapis", text: "Serwer sprawdza odpowiedź, zapisuje wiadomości i uzupełnia rejestr użycia tokenów." },
];

export default function PresentationPage() {
  return (
    <main className="app presentation-page">
      <section className="presentation-cover">
        <p className="presentation-eyebrow">PROJEKT KOŃCOWY · DEMO I ARCHITEKTURA</p>
        <h1>{PRODUCT_NAME}</h1>
        <p className="presentation-tagline">{PRODUCT_TAGLINE}</p>
        <p className="presentation-intro">Pomoc w wyborze gry lub akcesorium do platformy oraz odpowiedzi o ofercie oparte na dostępnych źródłach.</p>
        <div className="presentation-actions">
          <Link className="presentation-primary" href="/">Otwórz aplikację <span aria-hidden="true">↗</span></Link>
          <Link className="presentation-secondary" href={PRODUCT_LOGIN_URL}>Zaloguj się do demo</Link>
        </div>
        <div className="presentation-example"><span>PRZYKŁADOWE PYTANIE</span><p>{PRODUCT_EXAMPLE_QUESTION}</p></div>
      </section>

      <section className="presentation-section presentation-mission" aria-labelledby="presentation-mission-title">
        <div>
          <p className="presentation-kicker">MISJA PRODUKTU</p>
          <h2 id="presentation-mission-title">Pomoc w wyborze i codziennych zadaniach</h2>
        </div>
        <div className="presentation-copy">
          <p>Aplikacja pomaga dobrać grę lub akcesorium do platformy i preferencji gracza oraz wyjaśnia różnice między grami i ich edycjami. Odpowiada na pytania o ofertę na podstawie bazy wiedzy; gdy brakuje informacji, powinna powiedzieć to wprost.</p>
          <p>Czat może korzystać z narzędzi, takich jak wyszukiwarka internetowa, kalkulator, pogoda, mapa, kursy walut, kalendarz świąt, Wikipedia, zegar i tworzenie obrazów.</p>
          <p>Po zalogowaniu możesz prowadzić i przeglądać rozmowy, zapisywać informacje w profilu i notatki oraz uruchamiać misje: raport, porównanie produktów lub firm i porządkowanie notatek ze spotkania. Są też poranne briefingi, porządkowanie wiadomości, przesyłanie dokumentów do bazy wiedzy oraz panel użytkownika i panel administratora. Konto ma limity użycia, a administrator może przeglądać statystyki, zdarzenia bezpieczeństwa i zarządzać kontami.</p>
        </div>
      </section>

      <section className="presentation-section" aria-labelledby="presentation-capabilities-title">
        <div className="presentation-section-heading">
          <p className="presentation-kicker">CO ROBI AGENT</p>
          <h2 id="presentation-capabilities-title">Trzy zadania, jeden rozmówca</h2>
        </div>
        <div className="presentation-capabilities">
          {capabilities.map((item) => <article className="presentation-capability" key={item.number}>
            <span>{item.number}</span><h3>{item.title}</h3><p>{item.text}</p>
          </article>)}
        </div>
      </section>

      <section className="presentation-process" aria-labelledby="presentation-process-title">
        <div className="presentation-process-heading">
          <p className="presentation-kicker">JEDEN PROCES</p>
          <h2 id="presentation-process-title">Narzędzia, pamięć i RAG pracują razem</h2>
          <p>Główna rozmowa korzysta z jednego endpointu agenta. Model może wykonać kilka kroków: użyć narzędzia, przeczytać wynik i dopiero potem odpowiedzieć.</p>
        </div>
        <ol className="presentation-steps">
          {steps.map((step) => <li key={step.number}><span>{step.number}</span><div><h3>{step.title}</h3><p>{step.text}</p></div></li>)}
        </ol>
        <div className="presentation-tool-strip"><span>NARZĘDZIA Z KODU</span><p>Wyszukiwanie · kalkulator · czas · pogoda · mapa · waluty · święta · Wikipedia · obrazy · baza wiedzy · profil · notatki</p></div>
      </section>

      <section className="presentation-section presentation-safeguards" aria-labelledby="presentation-safety-title">
        <div className="presentation-section-heading">
          <p className="presentation-kicker">KONTA, DANE I KOSZTY</p>
          <h2 id="presentation-safety-title">Kontrola po stronie serwera</h2>
        </div>
        <div className="presentation-safety-grid">
          <article><span>01</span><h3>Logowanie</h3><p>Endpoint agenta odrzuca niezalogowane żądanie przed wywołaniem modelu. Panel administratora dodatkowo sprawdza listę dozwolonych adresów.</p></article>
          <article><span>02</span><h3>Limity</h3><p>Domyślnie konto ma 50 wywołań na godzinę i 10&nbsp;000 tokenów dziennie. Dzienny okres liczy się według czasu Europe/Warsaw.</p></article>
          <article><span>03</span><h3>Pomiar kosztu</h3><p>Użycie zapisuje model i tokeny wejściowe oraz wyjściowe. Panel liczy koszt jako szacunek na podstawie stawek w kodzie.</p></article>
          <article><span>04</span><h3>Granice danych</h3><p>Rozmowa jest sprawdzana względem konta. Klucz administracyjny Supabase pozostaje po stronie serwera.</p></article>
        </div>
      </section>

      <section className="presentation-section presentation-evidence" aria-labelledby="presentation-evidence-title">
        <div>
          <p className="presentation-kicker">SPRAWDZENIE</p>
          <h2 id="presentation-evidence-title">Co można odtworzyć i sprawdzić</h2>
          <p>W repozytorium są skrypty testujące limity, zmianę dnia w Warszawie, filtr odpowiedzi oraz dzielenie i sortowanie wiadomości.</p>
        </div>
        <div className="presentation-evidence-list">
          <p><strong>Build:</strong> <code>npm run build</code></p>
          <p><strong>Limity:</strong> <code>npm run usage-limit:test</code> i <code>npm run daily-limit:test</code></p>
          <p><strong>Wiadomości:</strong> <code>npm run email-triage-sort:test</code> i <code>npm run email-triage-split:test</code></p>
          <p><strong>Uruchomienie lokalne:</strong> <code>npm ci</code>, konfiguracja <code>.env.local</code>, potem <code>npm run dev</code></p>
        </div>
      </section>

      <footer className="presentation-footer">
        <span>{PRODUCT_NAME}</span><Link href="/">Przejdź do aplikacji ↑</Link>
      </footer>
    </main>
  );
}

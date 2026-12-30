"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { PRODUCT_EXAMPLE_QUESTION, PRODUCT_LOGIN_URL, PRODUCT_SIGNUP_URL } from "@/lib/product";
import { ThemeToggle } from "./ThemeProvider";

function TypedText({ text, startDelay = 0, speed = 18 }: { text: string; startDelay?: number; speed?: number }) {
  return (
    <span className="landing-typing">
      <span aria-hidden="true">{Array.from(text).map((character, index) => character === " "
        ? " "
        : <span className="landing-typed-char" style={{ animationDelay: `${startDelay + index * speed}ms` }} key={`${character}-${index}`}>{character}</span>)}</span>
      <span className="landing-sr-only">{text}</span>
    </span>
  );
}

const features = [
  {
    number: "01",
    title: "Dobór do Twojej platformy",
    text: "Powiedz, na czym grasz i czego szukasz — agent pomoże dobrać grę lub akcesorium.",
    mark: "⌕",
  },
  {
    number: "02",
    title: "Różnice, które mają znaczenie",
    text: "Zapytaj o różnice między grami i ich edycjami, zanim zdecydujesz, co wybrać.",
    mark: "↔",
  },
  {
    number: "03",
    title: "Odpowiedzi oparte na ofercie",
    text: "Agent sprawdza bazę wiedzy sklepu i mówi wprost, gdy nie ma w niej odpowiedzi.",
    mark: "✓",
  },
];

const situations = [
  { title: "Szukasz gry dla dwóch osób", text: "Chcesz wspólnej przygody i nie wiesz, od czego zacząć." },
  { title: "Masz już swoją platformę", text: "Chcesz dobrać do niej grę albo potrzebne akcesorium." },
  { title: "Porównujesz edycje", text: "Potrzebujesz prostego wyjaśnienia, czym różnią się dostępne wersje." },
];

const questions = [
  {
    question: "Czy muszę coś instalować?",
    answer: "Nie. Otwórz stronę w przeglądarce i załóż konto, żeby korzystać z czatu.",
  },
  {
    question: "Czy agent poda cenę albo dostępność?",
    answer: "Agent nie zgaduje. Przy pytaniach o ofertę sprawdza bazę wiedzy, a jeśli nie znajdzie odpowiedzi, powie to wprost.",
  },
  {
    question: "Co dzieje się z moimi rozmowami?",
    answer: "Po zalogowaniu wiadomości są zapisywane w rozmowie przypisanej do konta. W profilu mogą być zapisane imię i preferencje.",
  },
  {
    question: "Czy są limity korzystania?",
    answer: "Tak. Konto ma limit użycia na godzinę i dzienny limit pracy modelu. Po osiągnięciu limitu trzeba poczekać na jego odnowienie.",
  },
];

export default function LandingPage() {
  const pageRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = pageRef.current;
    if (!root || !("IntersectionObserver" in window)) return;
    document.documentElement.classList.add("landing-motion-ready");
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.14, rootMargin: "0px 0px -5% 0px" });
    root.querySelectorAll("[data-reveal]").forEach((item) => observer.observe(item));
    return () => {
      observer.disconnect();
      document.documentElement.classList.remove("landing-motion-ready");
    };
  }, []);

  return (
    <main className="landing" ref={pageRef}>
      <section className="landing-hero" aria-labelledby="landing-title">
        <div className="landing-hero-grid" aria-hidden="true" />
        <div className="landing-shell">
          <header className="landing-header">
            <a className="landing-brand" href="#top" aria-label="Doradca sklepu z grami — początek strony">
              <span className="landing-brand-icon" aria-hidden="true"><span /><span /><span /></span>
              <span>DORADCA <b>GIER</b></span>
            </a>
            <nav className="landing-nav" aria-label="Menu główne">
              <a href="#mozliwosci">Możliwości</a>
              <a href="#pytania">Pytania</a>
              <Link className="landing-presentation" href="/prezentacja">Prezentacja</Link>
              <ThemeToggle />
              <Link className="landing-login" href={PRODUCT_LOGIN_URL}>Zaloguj się</Link>
            </nav>
          </header>

          <div className="landing-hero-content" id="top">
            <div className="landing-hero-copy">
              <p className="landing-eyebrow"><span /> DORADCA SKLEPU Z GRAMI</p>
              <h1 id="landing-title">Wybierz grę, która pasuje <em>do Ciebie.</em></h1>
              <p className="landing-lead">Powiedz, na czym grasz i czego szukasz. Doradca pomoże dobrać grę lub akcesorium i sprawdzi informacje o ofercie.</p>
              <div className="landing-hero-actions">
                <Link className="landing-cta" href={PRODUCT_SIGNUP_URL}>Zacznij za darmo <span aria-hidden="true">↗</span></Link>
              </div>
            </div>

            <div className="landing-demo-wrap" data-reveal="from-right">
              <span className="landing-demo-orbit landing-demo-orbit-one" aria-hidden="true" />
              <span className="landing-demo-orbit landing-demo-orbit-two" aria-hidden="true" />
              <article className="landing-demo" aria-label="Przykład rozmowy z agentem">
                <div className="landing-demo-top"><span className="landing-demo-label">PRZYKŁAD</span><span className="landing-demo-status"><i /> Doradca sklepu z grami</span></div>
                <div className="landing-demo-question"><span className="landing-demo-speaker">TY</span><p><TypedText text={PRODUCT_EXAMPLE_QUESTION} speed={17} /></p></div>
                <div className="landing-demo-answer"><span className="landing-demo-speaker">AGENT</span><p><TypedText text="Jasne. Sprawdzę, które gry z oferty pasują do wspólnej przygody na PlayStation. Jeśli w bazie zabraknie informacji, powiem wprost." startDelay={1700} speed={13} /></p></div>
                <div className="landing-demo-footer"><span>Rozmowa przykładowa</span><span className="landing-demo-footer-mark" aria-hidden="true">✳</span></div>
              </article>
              <span className="landing-demo-caption">Najpierw platforma. Potem dobry wybór.</span>
            </div>
          </div>
          <a className="landing-scroll-cue" href="#problem"><span aria-hidden="true">↓</span> Zobacz, jak pomaga</a>
        </div>
      </section>

      <section className="landing-problem landing-section" id="problem" data-reveal="from-left" aria-labelledby="problem-title">
        <div className="landing-shell landing-problem-layout">
          <p className="landing-kicker">MNIEJ ZGADYWANIA</p>
          <div className="landing-problem-copy">
            <h2 id="problem-title">Wybór nie powinien zaczynać się od zgadywania.</h2>
            <div className="landing-problem-columns">
              <p><strong>Dziś:</strong> nie wiesz, czy gra zadziała na Twojej platformie, którą edycję wybrać ani gdzie znaleźć pewne informacje o ofercie.</p>
              <p><strong>Z agentem:</strong> opisujesz, czego szukasz, a on pomaga dobrać grę lub akcesorium i sprawdza dostępne informacje sklepu.</p>
            </div>
          </div>
          <span className="landing-problem-stamp" aria-hidden="true">DOBRY<br />WYBÓR<br /><b>↓</b></span>
        </div>
      </section>

      <section className="landing-features landing-section" id="mozliwosci" aria-labelledby="features-title">
        <div className="landing-shell">
          <div className="landing-section-heading" data-reveal="from-left">
            <p className="landing-kicker">KONKRETNA POMOC</p>
            <h2 id="features-title">Trzy rzeczy, od których zaczyna się dobry wybór.</h2>
          </div>
          <div className="landing-feature-list">
            {features.map((feature, index) => <article className="landing-feature-row" data-reveal={index === 1 ? "from-right" : "from-left"} key={feature.number}>
              <span className="landing-feature-number">{feature.number}</span>
              <div className="landing-feature-copy"><h3>{feature.title}</h3><p>{feature.text}</p></div>
              <span className="landing-feature-mark" aria-hidden="true">{feature.mark}</span>
            </article>)}
          </div>
        </div>
      </section>

      <section className="landing-steps landing-section" aria-labelledby="steps-title" data-reveal="from-right">
        <div className="landing-shell landing-steps-layout">
          <div className="landing-steps-intro"><p className="landing-kicker">TRZY PROSTE KROKI</p><h2 id="steps-title">Od pierwszego pytania dzieli Cię chwila.</h2></div>
          <ol className="landing-steps-list">
            <li><span>01</span><div><h3>Załóż konto</h3><p>Otwórz czat Doradcy sklepu z grami.</p></div></li>
            <li><span>02</span><div><h3>Kliknij przykład</h3><p>Gotowe pytanie pokaże Ci, od czego zacząć.</p></div></li>
            <li><span>03</span><div><h3>Zadaj własne pytanie</h3><p>Napisz, jakiej gry lub akcesorium szukasz.</p></div></li>
          </ol>
        </div>
      </section>

      <section className="landing-audience landing-section" aria-labelledby="audience-title">
        <div className="landing-shell landing-audience-layout">
          <div className="landing-audience-intro" data-reveal="from-left"><p className="landing-kicker">DLA CIEBIE, JEŚLI…</p><h2 id="audience-title">Chcesz po prostu wiedzieć, co wybrać.</h2><p>Nie musisz znać się na wszystkim. Wystarczy, że wiesz, na czym grasz i czego potrzebujesz.</p></div>
          <div className="landing-situations">
            {situations.map((situation, index) => <article className="landing-situation" data-reveal={index % 2 ? "from-right" : "from-left"} key={situation.title}><span>0{index + 1}</span><div><h3>{situation.title}</h3><p>{situation.text}</p></div><b aria-hidden="true">↗</b></article>)}
          </div>
        </div>
      </section>

      <section className="landing-faq landing-section" id="pytania" aria-labelledby="faq-title" data-reveal="from-left">
        <div className="landing-shell landing-faq-layout">
          <div className="landing-faq-intro"><p className="landing-kicker">DOBRZE WIEDZIEĆ</p><h2 id="faq-title">Zanim zaczniesz.</h2><p>Kilka prostych odpowiedzi na początek.</p></div>
          <div className="landing-faq-list">
            {questions.map((item) => <details className="landing-faq-item" key={item.question}><summary>{item.question}<span aria-hidden="true">+</span></summary><p>{item.answer}</p></details>)}
          </div>
        </div>
      </section>

      <section className="landing-last-call" data-reveal="from-right">
        <div className="landing-shell landing-last-call-inner"><span className="landing-last-mark" aria-hidden="true">✳</span><p className="landing-kicker">MASZ JUŻ PIERWSZE PYTANIE</p><h2>Sprawdź, co będzie pasować do Ciebie.</h2><Link className="landing-cta landing-cta-light" href={PRODUCT_SIGNUP_URL}>Zacznij za darmo <span aria-hidden="true">↗</span></Link></div>
      </section>

      <footer className="landing-footer"><div className="landing-shell landing-footer-inner"><a className="landing-brand landing-brand-footer" href="#top"><span className="landing-brand-icon" aria-hidden="true"><span /><span /><span /></span><span>DORADCA <b>GIER</b></span></a><p>Doradca sklepu z grami</p><a href="#top" className="landing-back-top">Na górę ↑</a></div></footer>
    </main>
  );
}

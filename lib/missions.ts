export type MissionField = {
  name: string;
  label: string;
  description: string;
  maxLength: number;
  type?: "text" | "textarea";
  minLines?: number;
  maxLines?: number;
};

export type MissionDefinition = {
  id: string;
  name: string;
  description: string;
  fields: MissionField[];
  instructions: string;
  workflow: "report" | "comparison" | "meeting";
};

export const MISSIONS: MissionDefinition[] = [
  {
    id: "raport",
    name: "Raport",
    description: "Znajdź aktualne informacje o wybranym temacie i przygotuj krótki raport ze źródłami.",
    fields: [{ name: "topic", label: "Temat raportu", description: "Wpisz temat, który mam sprawdzić w internecie.", maxLength: 200 }],
    instructions: "Przygotuj po polsku raport ze strukturą: Podsumowanie (dokładnie 3 zdania), Fakty (4–6 stwierdzeń), Czego nie udało się ustalić (konkretne braki), Wnioski (2–3 interpretacje, bez nowych faktów). Każdy fakt musi być poparty co najmniej jedną stroną zwróconą przez wyszukiwarkę. Aplikacja sama ponumeruje źródła i pokaże odnośniki. Nie wymyślaj adresów ani twierdzeń. Jeśli nie ma źródeł, nie twórz faktów ani wniosków i napisz wprost, że nie udało się ustalić informacji.",
    workflow: "report",
  },
  {
    id: "porownanie-firm",
    name: "Porównanie trzech firm",
    description: "Porównaj trzy firmy lub produkty według tych samych kryteriów, korzystając ze sprawdzonych informacji z internetu.",
    fields: [
      { name: "company1", label: "Pierwsza firma lub produkt", description: "Nazwa pierwszej firmy lub produktu", maxLength: 200 },
      { name: "company2", label: "Druga firma lub produkt", description: "Nazwa drugiej firmy lub produktu", maxLength: 200 },
      { name: "company3", label: "Trzecia firma lub produkt", description: "Nazwa trzeciej firmy lub produktu", maxLength: 200 },
      { name: "criteria", label: "Kryteria", description: "Wpisz od 2 do 5 kryteriów, oddzielając je przecinkami", maxLength: 500 },
      { name: "audience", label: "Dla kogo wybieramy", description: "Np. dla trzyosobowego biura z małym budżetem", maxLength: 200 },
    ],
    instructions: "Zbierz informacje o każdej z trzech wskazanych firm lub produktów w internecie. Porównuj wyłącznie na podstawie znalezionych informacji. Nie zgaduj i nie uzupełniaj luk wiedzą ogólną. Kryterium, którego nie da się ocenić na podstawie zebranych źródeł, oznacz jako brak danych. Jeśli ponad połowa komórek tabeli ma brak danych, rekomendacja ma informować, że nie ma podstaw do rekomendacji. W przeciwnym razie wskaż najlepszy wybór warunkowo: najlepszy wybór, jeśli zależy Ci na…; uzasadnij wyłącznie informacją z tabeli.",
    workflow: "comparison",
  },
  {
    id: "notatka-ze-spotkania",
    name: "Notatka ze spotkania",
    description: "Zamień luźne notatki w ustalenia, zadania i pytania otwarte.",
    fields: [{
      name: "notes",
      label: "Notatki ze spotkania",
      description: "Wklej kilka do kilkudziesięciu linii notatek",
      maxLength: 20000,
      type: "textarea",
      minLines: 3,
      maxLines: 100,
    }],
    instructions: "Pracujesz tylko na wklejonych notatkach. Nie używaj narzędzi ani wiedzy spoza tekstu, nie zapisuj i nie wysyłaj żadnych wiadomości. Uporządkuj wynik w sekcje Ustalenia, Zadania oraz Pytania otwarte. W zadaniach podaj osobę, treść zadania i termin. Jeśli notatki nie wskazują osoby, wpisz dokładnie „brak osoby”; jeśli nie wskazują terminu, wpisz dokładnie „brak terminu”. Nie wymyślaj osób, terminów ani ustaleń.",
    workflow: "meeting",
  },
];

export function getMission(id: unknown) {
  return MISSIONS.find((mission) => mission.id === id);
}

export type MissionField = {
  name: string;
  label: string;
  description: string;
  maxLength: number;
};

export type MissionDefinition = {
  id: string;
  name: string;
  description: string;
  fields: MissionField[];
  instructions: string;
  workflow: "report" | "comparison";
};

export const MISSIONS: MissionDefinition[] = [
  {
    id: "raport",
    name: "Raport",
    description: "Znajdź aktualne informacje o wybranym temacie i przygotuj krótki raport ze źródłami.",
    fields: [{ name: "topic", label: "Temat raportu", description: "Wpisz temat, który mam sprawdzić w internecie.", maxLength: 200 }],
    instructions: "Przygotuj po polsku raport. Użyj kolejno sekcji: Podsumowanie (dokładnie 3 zdania), Najważniejsze informacje (4–6 punktów), Wnioski (2–3 punkty). Nie twórz sekcji Źródła — aplikacja doda wyłącznie linki zwrócone przez wyszukiwanie. Opieraj twierdzenia na wynikach wyszukiwania. Jeśli wyszukiwanie nic nie zwróciło, powiedz to wprost i nie przedstawiaj niepotwierdzonych faktów jako sprawdzonych.",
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
    ],
    instructions: "Zbierz informacje o każdej z trzech wskazanych firm lub produktów w internecie. Porównuj wyłącznie na podstawie znalezionych informacji. Nie zgaduj i nie uzupełniaj luk wiedzą ogólną. Kryterium, którego nie da się ocenić na podstawie zebranych źródeł, oznacz jako brak danych.",
    workflow: "comparison",
  },
];

export function getMission(id: unknown) {
  return MISSIONS.find((mission) => mission.id === id);
}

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
};

export const MISSIONS: MissionDefinition[] = [
  {
    id: "raport",
    name: "Raport",
    description: "Znajdź aktualne informacje o wybranym temacie i przygotuj krótki raport ze źródłami.",
    fields: [{ name: "topic", label: "Temat raportu", description: "Wpisz temat, który mam sprawdzić w internecie.", maxLength: 200 }],
    instructions: "Przygotuj po polsku raport. Użyj kolejno sekcji: Podsumowanie (dokładnie 3 zdania), Najważniejsze informacje (4–6 punktów), Wnioski (2–3 punkty). Nie twórz sekcji Źródła — aplikacja doda wyłącznie linki zwrócone przez wyszukiwanie. Opieraj twierdzenia na wynikach wyszukiwania. Jeśli wyszukiwanie nic nie zwróciło, powiedz to wprost i nie przedstawiaj niepotwierdzonych faktów jako sprawdzonych.",
  },
];

export function getMission(id: unknown) {
  return MISSIONS.find((mission) => mission.id === id);
}

type SortableTriageCard = {
  error?: string;
  result?: { priority?: string };
};

export declare function sortTriageCards<T extends SortableTriageCard>(cards: T[]): T[];

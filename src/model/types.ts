export type Id = string;

export const LABELS = ["sun", "sky", "rose", "clay", "lilac"] as const;
export type Label = (typeof LABELS)[number];

export interface Board {
  id: Id;
  name: string;
  position: number;
}

export interface Lane {
  id: Id;
  boardId: Id;
  name: string;
  position: number;
}

export interface Card {
  id: Id;
  laneId: Id;
  title: string;
  notes: string;
  due: string | null; // YYYY-MM-DD, local date
  label: Label | null;
  position: number;
  createdAt: number;
  updatedAt: number;
}

export interface Data {
  boards: Record<Id, Board>;
  lanes: Record<Id, Lane>;
  cards: Record<Id, Card>;
}

export interface Rows {
  boards: Board[];
  lanes: Lane[];
  cards: Card[];
}

export interface Changes {
  upsert: Rows;
  delete: { boards: Id[]; lanes: Id[]; cards: Id[] };
}

/** Green was a label until it became the Done color; old green cards turn pink, same key. */
export function retireGreen(d: Data): Data {
  const old = Object.values(d.cards).filter((c) => (c.label as string) === "sage");
  if (!old.length) return d;
  const cards = { ...d.cards };
  for (const c of old) cards[c.id] = { ...c, label: "rose" };
  return { ...d, cards };
}

export const emptyData = (): Data => ({ boards: {}, lanes: {}, cards: {} });

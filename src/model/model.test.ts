import { describe, expect, it } from "vitest";
import { cardsOf, createBoard, createCard, deleteBoard, deleteCard, lanesOf, moveCard, moveLane, seed, stageOf, updateCard } from "./ops";
import { diff, isEmpty } from "./diff";
import { emptyData, retireGreen } from "./types";

const titles = (d: ReturnType<typeof emptyData>, laneId: string) => cardsOf(d, laneId).map((c) => c.title);

function board() {
  const b = createBoard(emptyData(), "B");
  const [a, z] = lanesOf(b.data, b.id);
  let d = b.data;
  for (const t of ["one", "two", "three"]) d = createCard(d, a.id, t).data;
  return { d, a: a.id, z: z.id, boardId: b.id };
}

describe("cards", () => {
  it("moves within a lane and across lanes, keeping positions dense", () => {
    let { d, a, z } = board();
    const three = cardsOf(d, a)[2].id;
    d = moveCard(d, three, a, 0);
    expect(titles(d, a)).toEqual(["three", "one", "two"]);
    d = moveCard(d, three, z, 0);
    expect(titles(d, a)).toEqual(["one", "two"]);
    expect(titles(d, z)).toEqual(["three"]);
    expect(cardsOf(d, a).map((c) => c.position)).toEqual([1, 2]);
  });

  it("returns the same object for a no-op move", () => {
    const { d, a } = board();
    const one = cardsOf(d, a)[0].id;
    expect(moveCard(d, one, a, 0)).toBe(d);
  });

  it("diff only carries rows that changed", () => {
    const { d, a } = board();
    const [one, two] = cardsOf(d, a);
    const next = updateCard(d, two.id, { title: "2" });
    const ch = diff(d, next);
    expect(ch.upsert.cards.map((c) => c.title)).toEqual(["2"]);
    expect(ch.upsert.lanes).toEqual([]);
    const del = deleteCard(next, one.id);
    const ch2 = diff(next, del);
    expect(ch2.delete.cards).toEqual([one.id]);
    expect(isEmpty(diff(del, del))).toBe(true);
  });

  it("deleting a board removes its lanes and cards", () => {
    const { d, boardId } = board();
    const gone = deleteBoard(d, boardId);
    expect(Object.keys(gone.lanes)).toHaveLength(0);
    expect(Object.keys(gone.cards)).toHaveLength(0);
    expect(diff(d, gone).delete.cards).toHaveLength(3);
  });

  it("reorders lanes", () => {
    const { d, boardId } = board();
    const first = lanesOf(d, boardId)[0];
    const moved = moveLane(d, first.id, 1);
    expect(lanesOf(moved, boardId)[1].id).toBe(first.id);
    expect(moveLane(moved, first.id, 5) === moved || lanesOf(moveLane(moved, first.id, 5), boardId).at(-1)!.id === first.id).toBe(true);
  });

  it("seeds one teaching board", () => {
    const d = seed();
    expect(Object.keys(d.boards)).toHaveLength(1);
    expect(Object.keys(d.cards).length).toBeGreaterThan(4);
  });
});

describe("lane stage", () => {
  it("reads doing and done from the lane name, and nothing from other names", () => {
    expect(["Doing", " in progress ", "WIP", "Review"].map(stageOf)).toEqual(["doing", "doing", "doing", "doing"]);
    expect(["Done", "Done!", "Shipped", "completed"].map(stageOf)).toEqual(["done", "done", "done", "done"]);
    expect(["To do", "Backlog", "Not done", "Doing later"].map(stageOf)).toEqual([undefined, undefined, undefined, undefined]);
  });
});

describe("retireGreen", () => {
  it("turns old green cards pink and leaves the rest alone", () => {
    const card = (id: string, label: string | null) => ({ id, laneId: "l", title: id, notes: "", due: null, label, position: 1, createdAt: 1, updatedAt: 1 });
    const d = { boards: {}, lanes: {}, cards: { a: card("a", "sage"), b: card("b", "sun"), c: card("c", null) } } as never;
    const out = retireGreen(d) as { cards: Record<string, { label: string | null }> };
    expect([out.cards.a.label, out.cards.b.label, out.cards.c.label]).toEqual(["rose", "sun", null]);
    const clean = { boards: {}, lanes: {}, cards: { b: card("b", "sun") } } as never;
    expect(retireGreen(clean)).toBe(clean);
  });
});

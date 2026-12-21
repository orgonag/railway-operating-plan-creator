import { describe, expect, it } from "vitest";
import {
  examplePlan,
  longestTrainTrack,
  starterTrain,
  starterTracks,
  extendCut,
  parseDeck,
  validateTracks,
  animatedUnits,
} from "../../src/storyboard/model";

describe("editable starters", () => {
  it("builds a connected yard with a real turnout move that survives import", () => {
    const deck = examplePlan();
    validateTracks(deck.tracks, []);
    expect(parseDeck(JSON.stringify(deck))).toEqual(deck);
    const start = deck.slides[1]!.units,
      move = deck.slides[2]!.motion!;
    expect(start[0]!.cut).not.toBe(start[1]!.cut);
    expect(move.translate).toBeFalsy();
    expect(animatedUnits(start, move, 0.2).some((u) => u.angle < 0)).toBe(true);
    expect(animatedUnits(start, move, 1)).toEqual(deck.slides[2]!.units);
    expect(deck.slides[2]!.units.every((u) => u.y === 320)).toBe(true);
  });

  it("fits a train on a reversed vertical segment and extends from the rear", () => {
    const line = starterTracks(false)[0]!;
    line.a = { x: 0, y: 180 };
    line.b = { x: 0, y: 0 };
    const tooShort = { ...line, a: { x: 0, y: 150 } };
    expect(longestTrainTrack([tooShort])).toBeUndefined();
    const units = starterTrain(longestTrainTrack([line, tooShort])!);
    expect(units.map((u) => u.y)).toEqual([21, 67, 113, 159]);
    const next = extendCut(units[3]!, units);
    expect(next.y).toBe(205);
    expect(next.cut).toBe(units[1]!.cut);
    expect(next.angle).toBe(-90);
  });
});

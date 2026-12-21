import { expect, it } from "vitest";
import {
  animatedUnits,
  blank,
  id,
  moveSlide,
  movementRoute,
  nextSlide,
  parseDeck,
  previewBounds,
  snap,
  starterTrain,
  turnoutTracks,
  validateTracks,
  type Track,
} from "../../src/storyboard/model";

// These coordinates reproduce three yards built in the editor. Test the moving
// cars independently of the anchor, including reversals by the rear car.
const rail = (x: number, y: number, end = 1120): Track => ({
  id: id(),
  a: { x, y },
  b: { x: end, y },
});
type Move = [number, number, ("rear" | "solo")?];
function checkYard(tracks: Track[], moves: Move[]) {
  const deck = blank();
  validateTracks(tracks, []);
  deck.tracks = tracks;
  nextSlide(deck).units = starterTrain(tracks[0]!);
  for (const [x, y, kind] of moves) {
    const before = deck.slides.at(-1)!.units;
    const anchor = kind === "rear" ? before.at(-1)! : before[0]!;
    const moving =
      kind === "solo"
        ? [anchor]
        : [anchor, ...before.filter((u) => u !== anchor)];
    const step = nextSlide(deck);
    moveSlide(
      deck,
      deck.slides.length - 1,
      moving.map((u) => u.id),
      movementRoute(tracks, anchor, { x, y }),
    );
    const motion = step.motion!;
    expect(motion.translate).toBeFalsy();
    const closeup = { x: 400, y: 280, width: 240, height: 140 };
    const frame = previewBounds(before, motion, closeup);
    expect(previewBounds(before, motion, frame)).toEqual(frame);
    for (let n = 0; n <= 60; n++) {
      const units = animatedUnits(before, motion, n / 60);
      for (const u of units) {
        if (!motion.ids.includes(u.id)) {
          expect(u).toEqual(before.find((v) => v.id === u.id));
          continue;
        }
        const point = snap(u, tracks)!.point;
        expect(Math.hypot(point.x - u.x, point.y - u.y)).toBeLessThan(0.01);
        const edge = Math.min(
          u.x - frame.x,
          frame.x + frame.width - u.x,
          u.y - frame.y,
          frame.y + frame.height - u.y,
        );
        expect(edge).toBeGreaterThan(24);
      }
    }
    const end = step.units.find((u) => u.id === anchor.id)!;
    expect(end.x).toBeCloseTo(x);
    expect(end.y).toBeCloseTo(y);
  }
  expect(parseDeck(JSON.stringify(deck))).toEqual(deck);
}
it("switches two industry spurs via a common lead", () => {
  checkYard(
    [
      rail(80, 360),
      ...turnoutTracks({ x: 340, y: 360 }, 0),
      ...turnoutTracks({ x: 420, y: 360 }, 1),
      rail(540, 300, 1040),
      rail(620, 420, 1040),
    ],
    [
      [922, 300],
      [266, 360],
      [922, 420],
    ],
  );
});
it("follows all three turnouts of a four-track ladder in both directions", () => {
  checkYard(
    [
      rail(80, 440),
      ...turnoutTracks({ x: 300, y: 440 }, 0),
      ...turnoutTracks({ x: 460, y: 380 }, 0),
      ...turnoutTracks({ x: 620, y: 320 }, 0),
      rail(500, 380),
      rail(660, 320),
      rail(820, 260),
    ],
    [
      [1020, 260],
      [128, 440, "rear"],
      [984, 320],
      [266, 440],
      [936, 380],
    ],
  );
});
it("leaves three cars stationary as the locomotive runs around them", () => {
  checkYard(
    [
      rail(80, 380),
      ...turnoutTracks({ x: 320, y: 380 }, 0),
      ...turnoutTracks({ x: 880, y: 380 }, 2),
      ...turnoutTracks({ x: 480, y: 380 }, 1),
      rail(520, 320, 680),
      rail(680, 440, 1000),
    ],
    [
      [710, 380],
      [1030, 380, "solo"],
      [578, 320, "solo"],
      [160, 380, "solo"],
      [526, 380, "solo"],
    ],
  );
});

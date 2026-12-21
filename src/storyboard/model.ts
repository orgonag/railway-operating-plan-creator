export interface Point {
  x: number;
  y: number;
}
export interface Track {
  id: string;
  turnout?: string;
  a: Point;
  b: Point;
}
export interface Unit extends Point {
  id: string;
  cut: string;
  kind: "loco" | "loaded" | "empty";
  angle: number;
  flipped: boolean;
}
export interface Annotation {
  id: string;
  kind: "text" | "arrow" | "end";
  a: Point;
  b: Point;
  text: string;
}
export interface Motion {
  translate?: boolean;
  /** Rail geometry, separate from the exact authored endpoints in path. */
  railPath?: Point[];
  /** Track beyond the anchor destination, used by cars ahead of it. */
  continuation?: Point[];
  ids: string[];
  path: Point[];
  approaches?: Record<string, Point[]>;
  offsets?: Record<string, number>;
}
export interface Slide {
  id: string;
  title: string;
  text: string;
  units: Unit[];
  annotations: Annotation[];
  motion?: Motion;
  pauseSeconds?: number;
  needsReview?: boolean;
}
export interface Deck {
  canvasWidth?: number;
  format: "railway-slides-1";
  title: string;
  tracks: Track[];
  labels: Annotation[];
  slides: Slide[];
}
let sequence = 0;
export const id = (): string => `s${Date.now().toString(36)}-${++sequence}`;
export const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
export const distance = (a: Point, b: Point): number =>
  Math.hypot(a.x - b.x, a.y - b.y);
export function blank(): Deck {
  return {
    format: "railway-slides-1",
    canvasWidth: 9600,
    title: "Untitled operating plan",
    tracks: [],
    labels: [],
    slides: [
      { id: id(), title: "Track layout", text: "", units: [], annotations: [] },
    ],
  };
}
export function nextSlide(deck: Deck): Slide {
  const prev = deck.slides[deck.slides.length - 1]!;
  const slide: Slide = {
    id: id(),
    title:
      deck.slides.length === 1
        ? "Starting snapshot"
        : `Service step ${deck.slides.length - 1}`,
    text: "",
    pauseSeconds: pauseSeconds(prev),
    units: copy(prev.units),
    annotations: [],
  };
  deck.slides.push(slide);
  return slide;
}
export function project(p: Point, a: Point, b: Point): Point {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const t = Math.max(
    0,
    Math.min(
      1,
      ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1),
    ),
  );
  return { x: a.x + t * dx, y: a.y + t * dy };
}
export function snap(
  p: Point,
  tracks: Track[],
): { point: Point; track: Track; angle: number } | undefined {
  let best: ReturnType<typeof snap>,
    min = Infinity;
  for (const track of tracks) {
    const point = project(p, track.a, track.b),
      d = distance(p, point);
    if (d < min) {
      min = d;
      best = {
        point,
        track,
        angle:
          (Math.atan2(track.b.y - track.a.y, track.b.x - track.a.x) * 180) /
          Math.PI,
      };
    }
  }
  return best;
}
const near = (a: Point, b: Point): boolean => distance(a, b) < 0.1;
// Small placement errors should not turn an entire cut into a rigid block.
const RAIL_TOLERANCE = 6;
function railPoint(
  p: Point,
  tracks: Track[],
  angle?: number,
): Point | undefined {
  // At a turnout, a slightly misplaced horizontal car may be closer to the
  // diagonal than its own rail. Prefer its heading among nearby candidates.
  if (angle !== undefined) {
    const candidates = tracks
      .map((t) => ({
        point: project(p, t.a, t.b),
        alignment: Math.abs(
          Math.cos(
            (angle * Math.PI) / 180 - Math.atan2(t.b.y - t.a.y, t.b.x - t.a.x),
          ),
        ),
      }))
      .filter((c) => distance(p, c.point) <= RAIL_TOLERANCE);
    candidates.sort(
      (a, b) =>
        b.alignment - a.alignment ||
        distance(p, a.point) - distance(p, b.point),
    );
    if (candidates.length) return candidates[0]!.point;
  }
  const nearest = snap(p, tracks);
  if (!nearest) return;
  if (distance(p, nearest.point) <= RAIL_TOLERANCE) return nearest.point;
  // Continue a free track end for overhanging cars, but never extend a junction.
  const { a, b } = nearest.track;
  const endpoint = near(nearest.point, a)
    ? a
    : near(nearest.point, b)
      ? b
      : undefined;
  if (
    !endpoint ||
    tracks.some(
      (t) =>
        t !== nearest.track &&
        distance(endpoint, project(endpoint, t.a, t.b)) < 0.1,
    )
  )
    return;
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1);
  const extended = { x: a.x + t * dx, y: a.y + t * dy };
  return distance(p, extended) <= RAIL_TOLERANCE ? extended : undefined;
}
/** Geometric routing only: endpoints touching a line form junctions. Crossing lines do not. */
export function route(
  tracks: Track[],
  start: Point,
  end: Point,
): Point[] | undefined {
  const from = snap(start, tracks),
    to = snap(end, tracks);
  if (!from || !to) return;
  const nodes: Point[] = [];
  const node = (p: Point): number => {
    const i = nodes.findIndex((n) => near(n, p));
    if (i >= 0) return i;
    nodes.push(p);
    return nodes.length - 1;
  };
  tracks.forEach((t) => {
    node(t.a);
    node(t.b);
  });
  const s = node(from.point),
    target = node(to.point);
  const edges = new Map<number, { to: number; d: number }[]>();
  for (const t of tracks) {
    const on = nodes
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => distance(p, project(p, t.a, t.b)) < 0.1)
      .sort((a, b) => distance(a.p, t.a) - distance(b.p, t.a));
    for (let i = 1; i < on.length; i++) {
      const a = on[i - 1]!,
        b = on[i]!,
        d = distance(a.p, b.p);
      edges.set(a.i, [...(edges.get(a.i) ?? []), { to: b.i, d }]);
      edges.set(b.i, [...(edges.get(b.i) ?? []), { to: a.i, d }]);
    }
  }
  const costs = nodes.map(() => Infinity),
    previous = nodes.map(() => -1),
    pending = new Set(nodes.map((_, i) => i));
  costs[s] = 0;
  while (pending.size) {
    let u = -1;
    for (const i of pending) if (u < 0 || costs[i]! < costs[u]!) u = i;
    if (u < 0 || !Number.isFinite(costs[u])) break;
    pending.delete(u);
    if (u === target) break;
    for (const e of edges.get(u) ?? []) {
      const cost = costs[u]! + e.d;
      if (cost < costs[e.to]!) {
        costs[e.to] = cost;
        previous[e.to] = u;
      }
    }
  }
  if (!Number.isFinite(costs[target])) return;
  const result: Point[] = [];
  for (let i = target; i >= 0; i = previous[i]!) {
    result.unshift(nodes[i]!);
    if (i === s) break;
  }
  return result.length > 1 ? result : [from.point, to.point];
}
/** Track geometry is a suggestion, never a constraint on authored equipment positions. */
export function movementRoute(
  tracks: Track[],
  start: Point,
  end: Point,
): Point[] {
  const heading =
    "angle" in start && typeof start.angle === "number"
      ? start.angle
      : undefined;
  const suggested = route(
    tracks,
    railPoint(start, tracks, heading) ?? start,
    end,
  );
  if (!suggested)
    return [
      { x: start.x, y: start.y },
      { x: end.x, y: end.y },
    ];
  const path: Point[] = [];
  // Replace tiny perpendicular endpoint connectors with a gentle approach.
  // Retain the exact drop position, including when snapping is disabled.
  const points = [...suggested];
  if (distance(start, points[0]!) <= RAIL_TOLERANCE) points.shift();
  if (
    points.length &&
    distance(end, points[points.length - 1]!) <= RAIL_TOLERANCE
  )
    points.pop();
  for (const p of [start, ...points, end]) {
    if (path.length && near(path[path.length - 1]!, p)) continue;
    path.push({ x: p.x, y: p.y });
    // Endpoint projections can add a pointless out-and-back along a straight line.
    while (path.length >= 3) {
      const [a, b, c] = path.slice(-3) as [Point, Point, Point];
      const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
      if (
        Math.abs(cross) >
        0.001 * Math.max(1, distance(a, b) * distance(b, c))
      )
        break;
      path.splice(path.length - 2, 1);
    }
  }
  if (path.length < 2)
    return [
      { x: start.x, y: start.y },
      { x: end.x, y: end.y },
    ];
  return path;
}
/** Continue past the anchor along connected rails, preferring straight ahead. */
function continueRoute(
  tracks: Track[],
  path: Point[],
  remaining: number,
): Point[] {
  const result = [path[path.length - 1]!];
  let previous = path[path.length - 2]!;
  const endpoints = tracks.flatMap((t) => [t.a, t.b]);
  const visited = new Set<string>();
  while (remaining > 0.1) {
    const current = result[result.length - 1]!;
    const incoming = distance(previous, current);
    if (incoming < 0.1) break;
    const candidates: { point: Point; alignment: number; key: string }[] = [];
    for (let i = 0; i < tracks.length; i++) {
      const t = tracks[i]!;
      if (distance(current, project(current, t.a, t.b)) >= 0.1) continue;
      // Touching endpoints split a track; ordinary crossings remain disconnected.
      const nodes = endpoints.filter(
        (p) => distance(p, project(p, t.a, t.b)) < 0.1,
      );
      for (const direction of [-1, 1]) {
        const forward = nodes
          .filter(
            (p) =>
              distance(p, current) > 0.1 &&
              ((p.x - current.x) * (t.b.x - t.a.x) +
                (p.y - current.y) * (t.b.y - t.a.y)) *
                direction >
                0.1,
          )
          .sort((a, b) => distance(current, a) - distance(current, b));
        const point = forward[0];
        if (!point) continue;
        const alignment =
          ((current.x - previous.x) * (point.x - current.x) +
            (current.y - previous.y) * (point.y - current.y)) /
          (incoming * distance(current, point));
        const key = `${i}:${direction}:${point.x}:${point.y}`;
        if (alignment >= -0.1 && !visited.has(key))
          candidates.push({ point, alignment, key });
      }
    }
    candidates.sort((a, b) => b.alignment - a.alignment);
    const next = candidates[0];
    if (!next) break; // A free end retains the existing tangent overhang behavior.
    visited.add(next.key);
    remaining -= distance(current, next.point);
    result.push(next.point);
    previous = current;
  }
  return result;
}
export const pathLength = (path: Point[]): number =>
  path.slice(1).reduce((sum, p, i) => sum + distance(path[i]!, p), 0);
export function along(path: Point[], at: number): Point & { angle: number } {
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!,
      b = path[i]!,
      len = distance(a, b);
    if (at <= len || i === path.length - 1) {
      const t = len ? at / len : 0;
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
      };
    }
    at -= len;
  }
  return { ...(path[0] ?? { x: 0, y: 0 }), angle: 0 };
}
export function reverses(path: Point[]): boolean {
  for (let i = 2; i < path.length; i++) {
    const a = path[i - 2]!,
      b = path[i - 1]!,
      c = path[i]!;
    const l = distance(a, b) * distance(b, c);
    if (
      l > 0 &&
      ((b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y)) / l < -0.1
    )
      return true;
  }
  return false;
}
/** Every selected unit follows the same curve at its authored longitudinal offset. */
export function animatedUnits(
  before: Unit[],
  motion: Motion,
  progress: number,
): Unit[] {
  const anchor = before.find((u) => u.id === motion.ids[0]);
  if (!anchor || motion.path.length < 2) return copy(before);
  const path = motion.translate
    ? motion.path
    : (motion.railPath ?? motion.path);
  const first = along(path, 0),
    r = (first.angle * Math.PI) / 180,
    len = pathLength(path);
  return before.map((u) => {
    if (!motion.ids.includes(u.id)) return copy(u);
    if (motion.translate) {
      const p = along(motion.path, len * progress);
      return {
        ...u,
        x: u.x + p.x - motion.path[0]!.x,
        y: u.y + p.y - motion.path[0]!.y,
      };
    }
    const offset =
      (motion.offsets && Object.hasOwn(motion.offsets, u.id)
        ? motion.offsets[u.id]
        : undefined) ??
      (u.x - anchor.x) * Math.cos(r) + (u.y - anchor.y) * Math.sin(r);
    const approach =
      motion.approaches && Object.hasOwn(motion.approaches, u.id)
        ? motion.approaches[u.id]
        : undefined;
    const travel = [
      ...(approach ? [...approach, ...path.slice(1)] : path),
      ...(motion.continuation?.slice(1) ?? []),
    ];
    const p = along(travel, len * progress + (approach ? 0 : offset));
    const initialAngle = along(travel, approach ? 0 : offset).angle;
    const direction =
      Math.cos(((u.angle - initialAngle) * Math.PI) / 180) < 0 ? 180 : 0;
    const turn =
      ((((p.angle + direction - u.angle + 180) % 360) + 360) % 360) - 180;
    if (motion.railPath) {
      const start = along(travel, approach ? 0 : offset);
      const end = motion.path[motion.path.length - 1]!;
      const railEnd = path[path.length - 1]!;
      // Ease small authored placement differences into/out of the rail route.
      // This preserves snapshots without extrapolating a perpendicular tail.
      const initialTurn =
        ((((initialAngle + direction - u.angle + 180) % 360) + 360) % 360) -
        180;
      return {
        ...u,
        x:
          p.x +
          (u.x - start.x) * (1 - progress) +
          (end.x - railEnd.x) * progress,
        y:
          p.y +
          (u.y - start.y) * (1 - progress) +
          (end.y - railEnd.y) * progress,
        angle: u.angle + turn - initialTurn * (1 - progress),
      };
    }
    return { ...u, ...p, angle: u.angle + turn };
  });
}
/** Move starting equipment as a rigid selection, including its spacing across
 * parallel tracks. A partial drag creates a separate cut for Step 2's +/−. */
export function repositionUnits(
  units: Unit[],
  ids: string[],
  anchor: Unit,
  destination: { point: Point; angle: number },
): Unit[] {
  const turn = destination.angle - anchor.angle;
  if (near(anchor, destination.point) && !turn) return units;
  const radians = (turn * Math.PI) / 180;
  const cos = Math.cos(radians),
    sin = Math.sin(radians);
  const moving = new Set(ids);
  const stationaryCuts = new Set(
    units.filter((u) => !moving.has(u.id)).map((u) => u.cut),
  );
  const splits = new Map<string, string>();
  return units.map((u) => {
    if (!moving.has(u.id)) return u;
    if (stationaryCuts.has(u.cut) && !splits.has(u.cut))
      splits.set(u.cut, id());
    const dx = u.x - anchor.x,
      dy = u.y - anchor.y;
    return {
      ...u,
      cut: splits.get(u.cut) ?? u.cut,
      x: destination.point.x + dx * cos - dy * sin,
      y: destination.point.y + dx * sin + dy * cos,
      angle: u.angle + turn,
    };
  });
}

/** A partial move splits the original cut for selection. Derive the split from
 * authored moves so older plans, Undo and revisions need no extra saved state.
 * Moving two groups together never implicitly joins them. */
export function selectableCut(deck: Deck, index: number, unit: Unit): string[] {
  let ids = deck.slides[index]!.units
    .filter((u) => u.cut === unit.cut)
    .map((u) => u.id);
  for (let i = index; i >= 2 && ids.length > 1; i--) {
    const motion = deck.slides[i]!.motion;
    if (!motion) continue;
    const moved = new Set(motion.ids);
    const pickedMoved = moved.has(unit.id);
    ids = ids.filter((id) => moved.has(id) === pickedMoved);
  }
  return ids;
}

export function selectedInBox(units: Unit[], a: Point, b: Point): string[] {
  return units
    .filter(
      (u) =>
        u.x >= Math.min(a.x, b.x) &&
        u.x <= Math.max(a.x, b.x) &&
        u.y >= Math.min(a.y, b.y) &&
        u.y <= Math.max(a.y, b.y),
    )
    .map((u) => u.id);
}
export function moveSlide(
  deck: Deck,
  index: number,
  ids: string[],
  path: Point[],
): void {
  if (index < 2) throw new Error("Movements start at Step 3.");
  if (path.length < 2 || pathLength(path) < 1)
    throw new Error("Choose a different destination.");
  if (reverses(path))
    throw new Error(
      "End this step before reversing. Add the reverse movement on the next slide.",
    );
  const slide = deck.slides[index]!,
    before = deck.slides[index - 1]!.units;
  if (!ids.length || ids.some((id) => !before.some((u) => u.id === id)))
    throw new Error("Select equipment to move.");
  const anchor = before.find((u) => u.id === ids[0])!;
  const railPath = path.map((p, i) =>
    i === 0 || i === path.length - 1
      ? (railPoint(p, deck.tracks, i === 0 ? anchor.angle : undefined) ?? p)
      : p,
  );
  const motion: Motion = {
    ids: [...ids],
    path: copy(railPath),
    approaches: Object.create(null) as Record<string, Point[]>,
    offsets: Object.create(null) as Record<string, number>,
  };
  const initial = along(railPath, 0),
    r = (initial.angle * Math.PI) / 180;
  for (const uid of ids) {
    const unit = before.find((u) => u.id === uid)!;
    const approach = movementRoute(
      deck.tracks,
      railPoint(unit, deck.tracks, unit.angle) ?? unit,
      railPath[0]!,
    );
    const last = approach[approach.length - 1]!,
      prev = approach[approach.length - 2]!;
    const behind =
      (last.x - prev.x) * Math.cos(r) + (last.y - prev.y) * Math.sin(r) > 0;
    if (behind && pathLength(approach) > 0.1)
      motion.approaches![uid] = approach;
    else motion.offsets![uid] = pathLength(approach);
  }

  const continuation = continueRoute(
    deck.tracks,
    railPath,
    Math.max(0, ...Object.values(motion.offsets!)),
  );
  if (continuation.length > 1) motion.continuation = continuation;

  // Curved cuts can follow tracks, but arbitrary/off-track arrangements must not
  // collapse onto a projected route. Translate the selection intact in that case.
  const initialUnits = animatedUnits(before, motion, 0);
  const destinationOffTrack = !railPoint(path[path.length - 1]!, deck.tracks);
  if (
    destinationOffTrack ||
    reverses(railPath) ||
    initialUnits.some((u, i) => distance(u, before[i]!) > RAIL_TOLERANCE)
  ) {
    motion.translate = true;
    delete motion.approaches;
    delete motion.offsets;
    delete motion.continuation;
  } else {
    motion.railPath = copy(railPath);
  }
  motion.path = copy(path);
  slide.units = animatedUnits(before, motion, 1);
  slide.motion = motion;
  delete slide.needsReview;
  deck.slides.slice(index + 1).forEach((s) => (s.needsReview = true));
}
/** Explicit bulk rebuild; work on a copy so a missing unit never partly updates the plan. */
export function rebuildRemaining(deck: Deck): number {
  const draft = copy(deck);
  let count = 0;
  for (let i = 2; i < draft.slides.length; i++) {
    const s = draft.slides[i]!;
    if (!s.needsReview) continue;
    const previous = draft.slides[i - 1]!.units;
    if (s.motion) {
      const m = s.motion;
      const anchor = previous.find((u) => u.id === m.ids[0]);
      if (!anchor || m.ids.some((id) => !previous.some((u) => u.id === id)))
        throw new Error(
          `Step ${i + 1} needs your attention: some equipment was removed. Use previous snapshot or redraw that movement, then rebuild the remaining steps. Nothing was changed.`,
        );
      moveSlide(
        draft,
        i,
        m.ids,
        movementRoute(draft.tracks, anchor, m.path[m.path.length - 1]!),
      );
    } else {
      s.units = copy(previous);
      delete s.needsReview;
    }
    count++;
  }
  deck.slides = draft.slides;
  return count;
}
/** Validate untrusted files before they can replace the current working plan. */
export function parseDeck(text: string): Deck {
  const value: unknown = JSON.parse(text);
  const record = (v: unknown): v is Record<string, unknown> =>
    typeof v === "object" && v !== null && !Array.isArray(v);
  const point = (v: unknown): v is Point =>
    record(v) && Number.isFinite(v.x) && Number.isFinite(v.y);
  const identifier = (v: unknown): v is string =>
    typeof v === "string" && v.length > 0;
  const unique = (ids: string[]): boolean => new Set(ids).size === ids.length;
  const annotation = (v: unknown): v is Annotation =>
    record(v) &&
    identifier(v.id) &&
    typeof v.kind === "string" &&
    ["text", "arrow", "end"].includes(v.kind) &&
    point(v.a) &&
    point(v.b) &&
    typeof v.text === "string";
  const annotations = (v: unknown): v is Annotation[] =>
    Array.isArray(v) && v.every(annotation) && unique(v.map((a) => a.id));
  const track = (v: unknown): v is Track =>
    record(v) &&
    identifier(v.id) &&
    (v.turnout === undefined || identifier(v.turnout)) &&
    point(v.a) &&
    point(v.b);
  const unit = (v: unknown): v is Unit =>
    record(v) &&
    point(v) &&
    identifier(v.id) &&
    identifier(v.cut) &&
    typeof v.kind === "string" &&
    ["loco", "loaded", "empty"].includes(v.kind) &&
    Number.isFinite(v.angle) &&
    typeof v.flipped === "boolean";
  if (
    !record(value) ||
    value.format !== "railway-slides-1" ||
    typeof value.title !== "string" ||
    !Array.isArray(value.tracks) ||
    !value.tracks.every(track) ||
    !unique(value.tracks.map((t) => t.id)) ||
    !annotations(value.labels) ||
    !Array.isArray(value.slides) ||
    !value.slides.length
  )
    throw new Error("This is not a railway slide plan.");
  if (
    value.canvasWidth !== undefined &&
    (typeof value.canvasWidth !== "number" ||
      ![1200, 2400, 4800, 9600].includes(value.canvasWidth))
  )
    throw new Error("Unsupported drawing size.");
  const slideIds: string[] = [];
  for (const s of value.slides) {
    if (
      !record(s) ||
      !identifier(s.id) ||
      typeof s.title !== "string" ||
      typeof s.text !== "string" ||
      !annotations(s.annotations) ||
      !Array.isArray(s.units) ||
      !s.units.every(unit) ||
      !unique(s.units.map((u) => u.id)) ||
      !unique([...value.labels, ...s.annotations].map((a) => a.id))
    )
      throw new Error("Invalid slide data.");
    slideIds.push(s.id);
    if (s.needsReview !== undefined && typeof s.needsReview !== "boolean")
      throw new Error("Invalid review status.");
    if (
      s.pauseSeconds !== undefined &&
      (typeof s.pauseSeconds !== "number" ||
        !Number.isFinite(s.pauseSeconds) ||
        s.pauseSeconds < 0 ||
        s.pauseSeconds > 3600)
    )
      throw new Error("Pause must be between 0 and 3600 seconds.");
    if (s.motion === undefined) continue;
    const units = s.units;
    const m = s.motion;
    if (
      !record(m) ||
      !Array.isArray(m.ids) ||
      !m.ids.length ||
      !m.ids.every(identifier) ||
      !unique(m.ids) ||
      !m.ids.every((id) => units.some((u) => u.id === id)) ||
      !Array.isArray(m.path) ||
      m.path.length < 2 ||
      !m.path.every(point) ||
      reverses(m.path)
    )
      throw new Error("Invalid movement path.");
    if (
      m.railPath !== undefined &&
      (!Array.isArray(m.railPath) ||
        m.railPath.length < 2 ||
        !m.railPath.every(point) ||
        reverses(m.railPath))
    )
      throw new Error("Invalid rail movement path.");
    if (
      m.continuation !== undefined &&
      (!Array.isArray(m.continuation) ||
        m.continuation.length < 2 ||
        !m.continuation.every(point) ||
        reverses([
          ...((m.railPath ?? m.path) as Point[]),
          ...m.continuation.slice(1),
        ]) ||
        !near(m.continuation[0]!, ((m.railPath ?? m.path) as Point[]).at(-1)!))
    )
      throw new Error("Invalid movement continuation.");
    if (m.translate !== undefined && typeof m.translate !== "boolean")
      throw new Error("Invalid movement mode.");
    if (
      m.approaches !== undefined &&
      (!record(m.approaches) ||
        !Object.values(m.approaches).every(
          (p) => Array.isArray(p) && p.length >= 2 && p.every(point),
        ))
    )
      throw new Error("Invalid approach path.");
    if (
      m.offsets !== undefined &&
      (!record(m.offsets) || !Object.values(m.offsets).every(Number.isFinite))
    )
      throw new Error("Invalid movement offset.");
  }
  if (!unique(slideIds)) throw new Error("Step identifiers must be unique.");
  // All persisted fields consumed by the editor have now been checked. Retain
  // unknown metadata and reviewable snapshots for backwards-compatible recovery.
  return value as unknown as Deck;
}

/** Fixed automatic animation duration; only the hold is author-controlled. */
export const MOVEMENT_MS = 2200;
export const DEFAULT_PAUSE = 3;
export function pauseSeconds(slide: Slide): number {
  return slide.pauseSeconds ?? DEFAULT_PAUSE;
}
export function movementMs(slide: Slide, index: number): number {
  return index > 1 && slide.motion ? MOVEMENT_MS : 0;
}
export function durationMs(slide: Slide, index: number): number {
  return movementMs(slide, index) + pauseSeconds(slide) * 1000;
}
export function totalMs(deck: Deck): number {
  return deck.slides.reduce((sum, s, i) => sum + durationMs(s, i), 0);
}
export function frameAt(
  deck: Deck,
  elapsed: number,
): { index: number; progress: number } {
  let index = 0;
  for (; index < deck.slides.length - 1; index++) {
    const duration = durationMs(deck.slides[index]!, index);
    if (elapsed < duration) break;
    elapsed -= duration;
  }
  const movement = movementMs(deck.slides[index]!, index);
  const t = movement ? Math.min(1, Math.max(0, elapsed / movement)) : 1;
  return { index, progress: t * t * (3 - 2 * t) };
}
/** Prefer exact endpoints, then rail connections, then grid; tolerance is supplied in world units. */
export function trackSnap(
  p: Point,
  tracks: Track[],
  tolerance = 12,
): { point: Point; connected: boolean } {
  const endpoints = tracks.flatMap((t) => [t.a, t.b]);
  const nearest = endpoints.sort((a, b) => distance(a, p) - distance(b, p))[0];
  if (nearest && distance(nearest, p) <= tolerance)
    return { point: copy(nearest), connected: true };
  const rail = snap(p, tracks);
  if (rail && distance(rail.point, p) <= tolerance)
    return { point: rail.point, connected: true };
  return {
    point: { x: Math.round(p.x / 20) * 20, y: Math.round(p.y / 20) * 20 },
    connected: false,
  };
}
/** Orthogonal drawing; test raw pointer proximity before rounding to the grid. */
export function straightEnd(
  start: Point,
  target: Point,
  tracks: Track[],
  enabled = true,
  tolerance = 12,
): Point {
  if (!enabled) return { ...target };
  const horizontal =
    Math.abs(target.x - start.x) >= Math.abs(target.y - start.y);
  const raw = horizontal
    ? { x: target.x, y: start.y }
    : { x: start.x, y: target.y };
  const candidates = tracks
    .flatMap((t) => [t.a, t.b])
    .filter((p) =>
      horizontal
        ? Math.abs(p.y - start.y) < 0.1
        : Math.abs(p.x - start.x) < 0.1,
    );
  const endpoint = candidates.sort(
    (a, b) => distance(a, raw) - distance(b, raw),
  )[0];
  if (endpoint && distance(endpoint, raw) <= tolerance) return copy(endpoint);
  // Intersect the chosen axis with any rail; never bend the new line to meet it.
  let best: Point | undefined,
    nearest = tolerance;
  for (const t of tracks) {
    const span = horizontal ? t.b.y - t.a.y : t.b.x - t.a.x;
    if (Math.abs(span) < 0.001) continue;
    const f = (horizontal ? start.y - t.a.y : start.x - t.a.x) / span;
    if (f < 0 || f > 1) continue;
    const p = {
      x: t.a.x + f * (t.b.x - t.a.x),
      y: t.a.y + f * (t.b.y - t.a.y),
    };
    const d = distance(p, raw);
    if (d <= nearest) {
      nearest = d;
      best = p;
    }
  }
  return (
    best ??
    (horizontal
      ? { x: Math.round(target.x / 20) * 20, y: start.y }
      : { x: start.x, y: Math.round(target.y / 20) * 20 })
  );
}
/** Translate a selection rigidly; the closest moved endpoint chooses a single connection. */
export function translateTracks(
  selected: Track[],
  rest: Track[],
  delta: Point,
  enabled = true,
  tolerance = 12,
): { tracks: Track[]; connection?: Point } {
  let dx = delta.x,
    dy = delta.y,
    connection: Point | undefined;
  if (enabled) {
    let best = tolerance;
    // Endpoints have priority over projections onto rail interiors.
    for (const endpointOnly of [true, false]) {
      let found = false;
      for (const t of selected)
        for (const p of [t.a, t.b]) {
          const target = { x: p.x + delta.x, y: p.y + delta.y };
          const candidates = endpointOnly
            ? rest.flatMap((t) => [t.a, t.b])
            : rest.map((t) => project(target, t.a, t.b));
          for (const q of candidates) {
            const d = distance(target, q);
            if (d <= best) {
              best = d;
              dx = delta.x + q.x - target.x;
              dy = delta.y + q.y - target.y;
              connection = copy(q);
              found = true;
            }
          }
        }
      if (found) break;
    }
    if (!connection) {
      dx = Math.round(delta.x / 20) * 20;
      dy = Math.round(delta.y / 20) * 20;
    }
  }
  return {
    tracks: selected.map((t) => ({
      ...t,
      a: { x: t.a.x + dx, y: t.a.y + dy },
      b: { x: t.b.x + dx, y: t.b.y + dy },
    })),
    connection,
  };
}

/** A turnout is one selectable object made of two connected segments. */
export function turnoutTracks(
  anchor: Point,
  orientation: number,
  group = id(),
): Track[] {
  const sx = orientation < 2 ? 1 : -1,
    sy = orientation % 2 === 0 ? -1 : 1;
  const bend = { x: anchor.x + sx * 80, y: anchor.y + sy * 60 };
  return [
    { id: id(), turnout: group, a: copy(anchor), b: bend },
    {
      id: id(),
      turnout: group,
      a: copy(bend),
      b: { x: bend.x + sx * 120, y: bend.y },
    },
  ];
}
/** Reject stacked rails and interior crossings, but allow endpoint junctions. */
export function pageSize(deck: Pick<Deck, "canvasWidth">): {
  width: number;
  height: number;
} {
  const width = deck.canvasWidth ?? 1200;
  return { width, height: (width * 700) / 1200 };
}
/** Widen a close-up only if the moving equipment would leave the preview.
 * Sample once on play, including the cars on either side of the dragged unit.
 */
export function previewBounds(
  before: Unit[],
  motion: Motion,
  view: Point & { width: number; height: number },
) {
  const ids = new Set(motion.ids);
  const moving = before.filter((u) => ids.has(u.id));
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  const include = ({ x, y }: Point) => {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  };
  motion.path.forEach(include);
  for (let frame = 0; frame <= 60; frame++)
    animatedUnits(moving, motion, frame / 60).forEach(include);
  // Leave room for the rotated body and wheels, even on diagonal rails.
  const margin = 26;
  if (
    left - margin >= view.x &&
    top - margin >= view.y &&
    right + margin <= view.x + view.width &&
    bottom + margin <= view.y + view.height
  )
    return view;
  const ratio = view.width / view.height;
  const width = Math.max(
    view.width,
    right - left + 100,
    (bottom - top + 100) * ratio,
  );
  const height = width / ratio;
  return {
    x: (left + right - width) / 2,
    y: (top + bottom - height) / 2,
    width,
    height,
  };
}

/** One content frame for every slide/export; the editor itself has no page edges. */
export function drawingBounds(
  deck: Deck,
  compact = false,
): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  const ps: Point[] = deck.tracks.flatMap((t) => [t.a, t.b]);
  for (const a of [
    ...deck.labels,
    ...deck.slides.flatMap((s) => s.annotations),
  ]) {
    ps.push(a.a, a.b);
    if (a.kind === "text") ps.push({ x: a.a.x + a.text.length * 12, y: a.a.y });
  }
  deck.slides.forEach((s, i) => {
    ps.push(...s.units);
    if (s.motion && i > 1) {
      ps.push(...s.motion.path);
      for (let n = 0; n <= 60; n++)
        ps.push(...animatedUnits(deck.slides[i - 1]!.units, s.motion, n / 60));
    }
  });
  if (!ps.length) return { x: 0, y: 0, width: 1200, height: 700 };
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const p of ps) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  if (compact)
    return {
      x: minX - 80,
      y: minY - 80,
      width: maxX - minX + 160,
      height: maxY - minY + 160,
    };
  const width = Math.max(
    1200,
    maxX - minX + 160,
    ((maxY - minY + 160) * 1200) / 700,
  );
  const height = (width * 700) / 1200;
  return {
    x: (minX + maxX - width) / 2,
    y: (minY + maxY - height) / 2,
    width,
    height,
  };
}
export function drawingViewBox(deck: Deck): string {
  const b = drawingBounds(deck);
  return `${b.x} ${b.y} ${b.width} ${b.height}`;
}
export function validateTracks(
  added: Track[],
  existing: Track[],
  page?: { width: number; height: number },
): void {
  const cross = (a: Point, b: Point) => a.x * b.y - a.y * b.x;
  const sub = (a: Point, b: Point) => ({ x: a.x - b.x, y: a.y - b.y });
  for (let i = 0; i < added.length; i++) {
    const a = added[i]!;
    if (distance(a.a, a.b) < 2)
      throw new Error("Track is too short. Choose an end farther away.");
    if (
      page &&
      [a.a, a.b].some(
        (p) => p.x < 0 || p.x > page.width || p.y < 0 || p.y > page.height,
      )
    )
      throw new Error(
        "Outside the drawing page. Choose a larger Drawing size, or zoom out to see the edges.",
      );
    for (const b of [...existing, ...added.slice(0, i)]) {
      const r = sub(a.b, a.a),
        s = sub(b.b, b.a),
        q = sub(b.a, a.a),
        den = cross(r, s);
      if (Math.abs(den) < 0.001) {
        if (Math.abs(cross(q, r)) > 0.01) continue;
        const len = r.x * r.x + r.y * r.y;
        const t = (q.x * r.x + q.y * r.y) / len,
          v = sub(b.b, a.a),
          u = (v.x * r.x + v.y * r.y) / len;
        if (
          (Math.min(1, Math.max(t, u)) - Math.max(0, Math.min(t, u))) *
            Math.sqrt(len) >
          0.5
        )
          throw new Error(
            "That overlaps an existing track. Connect at an end or choose a clear spot.",
          );
      } else {
        const t = cross(q, s) / den,
          u = cross(q, r) / den;
        if (t > 0.001 && t < 0.999 && u > 0.001 && u < 0.999)
          throw new Error(
            "That crosses another track. Shorten the line or choose another turnout direction.",
          );
      }
    }
  }
}

/** Editable starting points use the same geometry and movement rules as a hand-drawn plan. */
export function starterTracks(siding: boolean): Track[] {
  const line = (x: number, y: number, end: number): Track => ({
    id: id(),
    a: { x, y },
    b: { x: end, y },
  });
  const main = line(80, 380, 1120);
  if (!siding) return [main];
  return [main, ...turnoutTracks({ x: 340, y: 380 }, 0), line(540, 320, 920)];
}

// Leave room for all four centres and both end overhangs on the same segment.
export function longestTrainTrack(tracks: Track[]): Track | undefined {
  let best: Track | undefined;
  let length = 180;
  for (const track of tracks) {
    const d = distance(track.a, track.b);
    if (d >= length) {
      best = track;
      length = d;
    }
  }
  return best;
}

export function starterTrain(track: Track): Unit[] {
  const { a, b } = track;
  const length = distance(a, b);
  const dx = (b.x - a.x) / length,
    dy = (b.y - a.y) / length;
  const cars = id();
  return [0, 1, 2, 3].map((i) => {
    const offset = Math.min(186, length - 21) - i * 46;
    return {
      id: id(),
      cut: i === 0 ? id() : cars,
      kind: i === 0 ? "loco" : "loaded",
      x: a.x + offset * dx,
      y: a.y + offset * dy,
      angle: (Math.atan2(dy, dx) * 180) / Math.PI,
      flipped: false,
    };
  });
}

/** A train may be ordered nose to tail or tail to nose. Grow at the free end. */
export function extendCut(last: Unit, equipment: Unit[]): Unit {
  const radians = (last.angle * Math.PI) / 180;
  const dx = 46 * Math.cos(radians),
    dy = 46 * Math.sin(radians);
  const forward = { x: last.x + dx, y: last.y + dy };
  const back = { x: last.x - dx, y: last.y - dy };
  const occupied = (point: Point) =>
    equipment.some((u) => distance(u, point) < 20);
  const position = occupied(forward) && !occupied(back) ? back : forward;
  return { ...last, ...position, id: id() };
}

export function examplePlan(): Deck {
  const deck = blank();
  deck.title = "Mill siding";
  deck.tracks = starterTracks(true);
  const label = (text: string, x: number, y: number): Annotation => ({
    id: id(),
    kind: "text",
    text,
    a: { x, y },
    b: { x, y },
  });
  deck.labels = [label("Mill siding", 677, 272), label("Main track", 92, 430)];
  deck.slides[0]!.pauseSeconds = 1;
  const start = nextSlide(deck);
  start.title = "Arrive with three loads";
  start.units = starterTrain(deck.tracks[0]!);
  const move = nextSlide(deck);
  move.title = "Take the siding";
  move.text = "Move the locomotive and three loaded cars onto the mill siding.";
  moveSlide(
    deck,
    2,
    start.units.map((u) => u.id),
    movementRoute(deck.tracks, start.units[0]!, { x: 838, y: 320 }),
  );
  return deck;
}

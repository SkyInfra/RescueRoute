import { useEffect, useRef, useState } from 'react';
import { Application, Container, Graphics, Text } from 'pixi.js';
import { Crosshair, Grid2X2, Layers3, Minus, Plus } from 'lucide-react';
import type { Point, Terrain, Vehicle, Victim } from './types';

const TILE = 40;
const palette: Record<Terrain, number> = {
  road: 0x253044,
  congested: 0x4d3e29,
  damaged: 0x534337,
  danger: 0x612e2b,
  blocked: 0x432e3c,
  building: 0x233952,
  commercial: 0x30445d,
  water: 0x142e48,
  park: 0x213f38,
  hospital: 0x24495a,
  station: 0x513234,
  center: 0x35476c,
  bridge: 0x445365,
};
type MapProps = {
  grid: Terrain[][];
  vehicles?: Vehicle[];
  victims?: Victim[];
  paths?: Point[][];
  visited?: Point[];
  frontier?: Point[];
  current?: Point;
  selected?: Point;
  onSelect?: (p: Point) => void;
  label?: string;
  compact?: boolean;
};
const passable = (terrain?: Terrain) =>
  !!terrain && !['building', 'commercial', 'water', 'blocked'].includes(terrain);
const same = (a?: Point, b?: Point) => Boolean(a && b && a[0] === b[0] && a[1] === b[1]);
const routeColors = [0xff790e, 0x43b5fa, 0x9d7bf8, 0x43d5a2];

function drawGround(graph: Graphics, grid: Terrain[][], lines: boolean) {
  graph.clear();
  for (const [y, row] of grid.entries())
    for (const [x, terrain] of row.entries()) {
      const px = x * TILE,
        py = y * TILE,
        centerX = px + 20,
        centerY = py + 20;
      graph.rect(px, py, TILE, TILE).fill(0x142131);
      if (terrain === 'building' || terrain === 'commercial') {
        const roof = palette[terrain];
        graph.roundRect(px + 5, py + 7, 32, 31, 3).fill({ color: 0x050b14, alpha: 0.68 });
        graph
          .roundRect(px + 3, py + 3, 31, 30, 3)
          .fill(roof)
          .stroke({ color: 0x476078, width: 0.8 });
        graph.rect(px + 7, py + 7, 23, 5).fill({ color: 0x647d96, alpha: 0.32 });
        graph.rect(px + 7, py + 15, 23, 14).fill({ color: 0x172a3e, alpha: 0.45 });
        for (let slot = 0; slot < 3; slot++)
          graph.rect(px + 8 + slot * 7, py + 25, 4, 2).fill({ color: 0x779ab5, alpha: 0.56 });
      } else if (terrain === 'park') {
        graph
          .roundRect(px + 2, py + 2, 36, 36, 4)
          .fill(palette.park)
          .stroke({ color: 0x355449, width: 1 });
        for (const [dx, dy] of [
          [9, 11],
          [26, 11],
          [20, 26],
          [31, 29],
          [8, 29],
        ]) {
          graph.circle(px + dx + 1, py + dy + 2, 4.8).fill(0x132d2b);
          graph.circle(px + dx, py + dy, 4.3).fill(0x386157);
        }
      } else if (terrain === 'water') {
        graph.rect(px, py, 40, 40).fill(palette.water);
        for (let line = 0; line < 3; line++)
          graph
            .moveTo(px + 4 + line * 5, py + 8 + line * 10)
            .lineTo(px + 24 + line * 5, py + 8 + line * 10)
            .stroke({ color: 0x347393, width: 1, alpha: 0.42 });
      } else {
        graph.rect(px + 2, py + 2, 36, 36).fill(palette[terrain]);
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          if (passable(grid[y + dy]?.[x + dx])) {
            graph
              .moveTo(centerX + dx * 12, centerY + dy * 12)
              .lineTo(centerX + dx * 18, centerY + dy * 18)
              .stroke({ color: 0x8290a0, width: 0.8, alpha: 0.35 });
          }
        }
        if (['hospital', 'station', 'center'].includes(terrain)) {
          graph
            .roundRect(px + 8, py + 8, 24, 24, 5)
            .fill(palette[terrain])
            .stroke({ color: terrain === 'hospital' ? 0x53c4de : 0x91a7df, width: 1 });
          graph
            .moveTo(centerX - 5, centerY)
            .lineTo(centerX + 5, centerY)
            .moveTo(centerX, centerY - 5)
            .lineTo(centerX, centerY + 5)
            .stroke({ color: 0xc6e6f0, width: 2 });
        }
        if (terrain === 'danger' || terrain === 'blocked' || terrain === 'damaged') {
          const color = terrain === 'blocked' ? 0xff686b : 0xff9c44;
          graph.rect(px + 2, py + 2, 36, 36).stroke({ color, width: 1, alpha: 0.7 });
          for (let i = 0; i < 4; i++)
            graph
              .moveTo(px + 5 + i * 7, py + 10)
              .lineTo(px + 10 + i * 7, py + 5)
              .stroke({ color, width: 1.6, alpha: 0.6 });
          if (terrain === 'blocked')
            graph
              .moveTo(px + 13, py + 13)
              .lineTo(px + 27, py + 27)
              .moveTo(px + 27, py + 13)
              .lineTo(px + 13, py + 27)
              .stroke({ color, width: 2 });
        }
      }
      if (lines) graph.rect(px, py, TILE, TILE).stroke({ color: 0x7890ae, width: 0.65, alpha: 0.42 });
    }
}

function drawOverlay(graph: Graphics, props: MapProps) {
  graph.clear();
  for (const [points, color] of [
    [props.visited, 0x4098ff],
    [props.frontier, 0x53e3ac],
  ] as const) {
    for (const [x, y] of points ?? [])
      graph.rect(x * TILE + 2, y * TILE + 2, 36, 36).fill({ color, alpha: 0.29 });
  }
  for (const [index, path] of (props.paths ?? []).entries()) {
    if (!path.length) continue;
    const color = routeColors[index % routeColors.length];
    path.forEach(([x, y], step) => {
      const coords = [x * TILE + 20, y * TILE + 20] as const;
      if (step === 0) graph.moveTo(...coords);
      else graph.lineTo(...coords);
    });
    graph.stroke({ color, width: 3, cap: 'round', join: 'round' });
    for (const [x, y] of path) graph.circle(x * TILE + 20, y * TILE + 20, 2).fill(color);
  }
  for (const point of [props.current, props.selected]) {
    if (point)
      graph
        .roundRect(point[0] * TILE + 2, point[1] * TILE + 2, 36, 36, 5)
        .stroke({ color: 0xffc075, width: 2 });
  }
  for (const victim of props.victims ?? []) {
    if (['rescued', 'transporting'].includes(victim.status ?? '')) continue;
    const [x, y] = victim.position;
    const color =
      victim.status === 'unreachable' ? 0x8992a5 : victim.severity === 'critical' ? 0xff636c : 0xffb552;
    graph
      .circle(x * TILE + 20, y * TILE + 20, 12)
      .fill({ color, alpha: 0.22 })
      .stroke({ color, width: 0.8, alpha: 0.8 });
    graph
      .poly([
        x * TILE + 20,
        y * TILE + 13,
        x * TILE + 27,
        y * TILE + 20,
        x * TILE + 20,
        y * TILE + 27,
        x * TILE + 13,
        y * TILE + 20,
      ])
      .fill(color);
    graph.circle(x * TILE + 20, y * TILE + 20, 2).fill(0x192331);
  }
}

function drawVehicle(sprite: Graphics, vehicle: Vehicle) {
  const color = vehicle.kind === 'firetruck' ? 0xff754e : 0x5ce5e5;
  sprite
    .clear()
    .roundRect(-14, -9, 28, 18, 5)
    .fill({ color, alpha: 0.19 })
    .roundRect(-10, -6, 20, 12, 3)
    .fill(0x182232)
    .stroke({ color, width: 1.5 })
    .rect(-8, -4, 6, 8)
    .fill(color)
    .rect(4, -4, 4, 8)
    .fill({ color, alpha: 0.6 });
  sprite
    .moveTo(-1, 0)
    .lineTo(4, 0)
    .moveTo(1.5, -2.5)
    .lineTo(1.5, 2.5)
    .stroke({ color: 0xf8fafc, width: 1.3 });
}

export function CityMap(props: MapProps) {
  const host = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const [grid, setGrid] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [fallback, setFallback] = useState(false);
  const [dragging, setDragging] = useState(false);
  const frame = useRef({ grid, zoom, pan });
  frame.current = { grid, zoom, pan };
  const transform = useRef({ x: 0, y: 0, scale: 1 });
  const drag = useRef<{ x: number; y: number; offsetX: number; offsetY: number; moved: boolean } | null>(
    null,
  );

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    const app = new Application();
    let disposed = false;
    let ready = false;
    let resizeObserver: ResizeObserver | undefined;
    const cleanup = () => {
      resizeObserver?.disconnect();
      app.destroy(true, { children: true });
    };
    app
      .init({
        resizeTo: container,
        background: 0x101b2a,
        antialias: true,
        resolution: Math.min(devicePixelRatio, 2),
        autoDensity: true,
        preference: 'webgl',
      })
      .then(() => {
        ready = true;
        if (disposed) {
          cleanup();
          return;
        }
        app.canvas.setAttribute('aria-label', 'Rendered city tiles');
        container.appendChild(app.canvas);
        // Sidebar and grid changes resize the element without a window resize.
        resizeObserver = new ResizeObserver(() => app.resize());
        resizeObserver.observe(container);
        const map = new Container();
        const hazards = new Graphics();
        const ground = new Graphics(),
          overlay = new Graphics(),
          units = new Container(),
          labels = new Container();
        map.addChild(ground, hazards, overlay, units, labels);
        app.stage.addChild(map);
        const vehicles = new Map<string, { sprite: Graphics; target: Point }>();
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        let tiles: Terrain[][] | undefined, previous: MapProps | undefined;
        let lines = false;
        app.ticker.add((ticker) => {
          const data = latest.current;
          const view = frame.current;
          const width = data.grid[0].length * TILE,
            height = data.grid.length * TILE;
          const scale =
            Math.min((app.screen.width - 30) / width, (app.screen.height - 30) / height) * view.zoom;
          if (scale <= 0) return;
          const x = (app.screen.width - width * scale) / 2 + view.pan.x;
          const y = (app.screen.height - height * scale) / 2 + view.pan.y;
          transform.current = { x, y, scale };
          map.position.set(x, y);
          map.scale.set(scale);
          if (tiles !== data.grid || lines !== view.grid) {
            drawGround(ground, data.grid, view.grid);
            hazards.clear();
            for (const [y, row] of data.grid.entries()) {
              for (const [x, terrain] of row.entries()) {
                if (terrain === 'danger')
                  hazards
                    .roundRect(x * TILE + 4, y * TILE + 4, 32, 32, 3)
                    .stroke({ color: 0xff7b48, width: 2 });
              }
            }

            for (const child of labels.removeChildren()) child.destroy();
            if (view.grid) {
              for (let col = 0; col < data.grid[0].length; col++) {
                const text = new Text({
                  text: String(col),
                  style: { fontFamily: 'monospace', fontSize: 10, fill: 0x92aac0 },
                });
                text.position.set(col * TILE + 3, 2);
                labels.addChild(text);
              }
            }
            tiles = data.grid;
            lines = view.grid;
          }
          hazards.alpha = reduced ? 0.5 : 0.48 + 0.23 * Math.sin(performance.now() / 420);
          if (previous !== data) {
            drawOverlay(overlay, data);
            for (const [id, { sprite }] of vehicles) {
              if (!data.vehicles?.some((unit) => unit.id === id)) {
                sprite.destroy();
                vehicles.delete(id);
              }
            }
            previous = data;
          }
          for (const unit of data.vehicles ?? []) {
            const tx = unit.position[0] * TILE + 20,
              ty = unit.position[1] * TILE + 20;
            let entry = vehicles.get(unit.id);
            if (!entry) {
              const sprite = new Graphics();
              drawVehicle(sprite, unit);
              sprite.position.set(tx, ty);
              entry = { sprite, target: unit.position };
              vehicles.set(unit.id, entry);
              units.addChild(sprite);
            } else if (!same(entry.target, unit.position)) {
              // Finish the last cardinal move before turning. Snap to the authoritative cell
              // after a reset or when the browser receives a discontinuous update.
              const distance =
                Math.abs(entry.target[0] - unit.position[0]) +
                Math.abs(entry.target[1] - unit.position[1]);
              entry.sprite.position.set(
                distance === 1 ? entry.target[0] * TILE + 20 : tx,
                distance === 1 ? entry.target[1] * TILE + 20 : ty,
              );
              entry.target = unit.position;
            }
            const { sprite } = entry;
            const blend = reduced ? 1 : Math.min(1, ticker.deltaTime * 0.22);
            sprite.position.set(sprite.x + (tx - sprite.x) * blend, sprite.y + (ty - sprite.y) * blend);
          }
        });
      })
      .catch(() => {
        if (!disposed) setFallback(true);
      });
    return () => {
      disposed = true;
      if (ready) cleanup();
    };
  }, []);
  const hasAsset = Boolean(props.grid.length);
  return (
    <div className={`map-wrap ${props.compact ? 'compact-map' : ''}`}>
      <div
        className="map-window"
        role="region"
        aria-label={props.label ?? 'Interactive city map'}
        onPointerDown={(event) => {
          drag.current = {
            x: event.clientX,
            y: event.clientY,
            offsetX: pan.x,
            offsetY: pan.y,
            moved: false,
          };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (!start) return;
          const dx = event.clientX - start.x,
            dy = event.clientY - start.y;
          if (Math.abs(dx) + Math.abs(dy) > 5 || start.moved) {
            start.moved = true;
            setDragging(true);
            setPan({ x: start.offsetX + dx, y: start.offsetY + dy });
          }
        }}
        onPointerCancel={() => {
          drag.current = null;
          setDragging(false);
        }}
        onPointerUp={(event) => {
          const start = drag.current;
          drag.current = null;
          setDragging(false);
          if (!start || start.moved || !props.onSelect) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          const { x, y, scale } = transform.current;
          const matrix = svg.current?.getScreenCTM();
          const local = matrix
            ? new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
            : {
                x: (event.clientX - bounds.left - x) / scale,
                y: (event.clientY - bounds.top - y) / scale,
              };
          const point: Point = [Math.floor(local.x / TILE), Math.floor(local.y / TILE)];
          if (props.grid[point[1]]?.[point[0]]) props.onSelect(point);
        }}
        style={{ cursor: dragging ? 'grabbing' : props.onSelect ? 'crosshair' : 'grab' }}
      >
        {hasAsset && !fallback && <div ref={host} className="map-canvas" />}
        {fallback && (
          <svg
            ref={svg}
            style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
            viewBox={`0 0 ${props.grid[0].length * TILE} ${props.grid.length * TILE}`}
            className="svg-map"
            aria-label="City grid"
          >
            {props.grid.flatMap((row, y) =>
              row.map((terrain, x) => (
                <rect
                  key={`${x}:${y}`}
                  x={x * 40}
                  y={y * 40}
                  width={39}
                  height={39}
                  fill={`#${palette[terrain].toString(16).padStart(6, '0')}`}
                  stroke={
                    same(props.selected, [x, y]) || same(props.current, [x, y])
                      ? '#ff9a3c'
                      : grid
                        ? '#7890ae'
                        : 'none'
                  }
                />
              )),
            )}
            {[
              { points: props.visited, color: '#4098ff' },
              { points: props.frontier, color: '#53e3ac' },
            ].flatMap(({ points, color }) =>
              (points ?? []).map(([x, y]) => (
                <rect
                  key={`${color}-${x}-${y}`}
                  x={x * TILE + 2}
                  y={y * TILE + 2}
                  width={36}
                  height={36}
                  fill={color}
                  opacity={0.29}
                />
              )),
            )}
            {(props.paths ?? []).map((path, i) => (
              <polyline
                key={i}
                points={path.map(([x, y]) => `${x * 40 + 20},${y * 40 + 20}`).join(' ')}
                fill="none"
                stroke={`#${routeColors[i % 4].toString(16)}`}
                strokeWidth={3}
              />
            ))}
            {props.victims
              ?.filter((v) => v.status !== 'rescued')
              .map((v) => (
                <circle
                  key={v.id}
                  cx={v.position[0] * 40 + 20}
                  cy={v.position[1] * 40 + 20}
                  r={7}
                  fill="#ff6774"
                />
              ))}
            {props.vehicles?.map((v) => (
              <rect
                key={v.id}
                x={v.position[0] * 40 + 11}
                y={v.position[1] * 40 + 14}
                width={18}
                height={12}
                rx={3}
                fill="#5ce5e5"
              />
            ))}
          </svg>
        )}
      </div>
      {!props.compact && (
        <div className="map-tools">
          <button
            aria-label="Zoom in"
            title="Zoom in"
            onClick={() => setZoom((value) => Math.min(3, value + 0.25))}
          >
            <Plus size={17} />
          </button>
          <button
            aria-label="Zoom out"
            title="Zoom out"
            onClick={() => setZoom((value) => Math.max(0.5, value - 0.25))}
          >
            <Minus size={17} />
          </button>
          <button
            aria-label="Reset map view"
            title="Reset map view"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
          >
            <Crosshair size={16} />
          </button>
          <button
            aria-label="Toggle educational grid"
            title="Toggle educational grid"
            aria-pressed={grid}
            onClick={() => setGrid(!grid)}
          >
            {grid ? <Layers3 size={16} /> : <Grid2X2 size={16} />}
          </button>
        </div>
      )}
    </div>
  );
}

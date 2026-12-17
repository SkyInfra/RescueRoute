import { useEffect, useRef, useState } from 'react';
import { Application, Container, Graphics, Text } from 'pixi.js';
import { Crosshair, Grid2X2, Layers3, Minus, Plus } from 'lucide-react';
import type { Incident, Point, Terrain, Vehicle, Victim } from './types';

import { drawGround, drawVehicle, palette, TILE } from './cityGraphics';

type MapProps = {
  grid: Terrain[][];
  vehicles?: Vehicle[];
  victims?: Victim[];
  paths?: Point[][];
  visited?: Point[];
  frontier?: Point[];
  current?: Point;
  candidate?: Point;
  selected?: Point;
  onSelect?: (p: Point) => void;
  label?: string;
  compact?: boolean;
  costs?: Partial<Record<Terrain, number>>;
  incidents?: Incident[];
  follow?: string;
  tall?: boolean;
};
const same = (a?: Point, b?: Point) => Boolean(a && b && a[0] === b[0] && a[1] === b[1]);
const routeColors = [0xf66c28, 0x3288d5, 0x9e64d4, 0x2f8f6e];
const terrainCosts: Partial<Record<Terrain, number>> = {
  road: 1,
  congested: 3,
  damaged: 5,
  danger: 8,
  park: 2,
  hospital: 1,
  station: 1,
  center: 1,
  bridge: 1,
};

function drawOverlay(g: Graphics, props: MapProps) {
  g.clear();
  for (const [points, color] of [
    [props.visited, 0x2587d4],
    [props.frontier, 0x8751cf],
  ] as const) {
    for (const [x, y] of points ?? [])
      g.roundRect(x * TILE + 4, y * TILE + 4, TILE - 8, TILE - 8, 5)
        .fill({ color, alpha: 0.53 })
        .stroke({ color, width: 1.2, alpha: 0.9 });
  }
  for (const [index, path] of (props.paths ?? []).entries()) {
    const color = routeColors[index % routeColors.length];
    for (const [width, shade] of [
      [8, 0xfff7de],
      [4.5, color],
    ]) {
      if (path.length < 2) continue;
      path.forEach(([x, y], i) => {
        if (i === 0) g.moveTo(x * TILE + 24, y * TILE + 24);
        else g.lineTo(x * TILE + 24, y * TILE + 24);
      });
      g.stroke({ color: shade, width, cap: 'round', join: 'round' });
    }
    if (path.length) {
      const [x, y] = path[path.length - 1];
      g.circle(x * TILE + 24, y * TILE + 24, 6)
        .fill(color)
        .stroke({ color: 0xfff7de, width: 2 });
    }
  }
  for (const [point, color] of [
    [props.selected, 0xffffff],
    [props.candidate, 0xffffff],
    [props.current, 0xffd356],
  ] as const) {
    if (point)
      g.roundRect(point[0] * TILE + 3, point[1] * TILE + 3, TILE - 6, TILE - 6, 6)
        .stroke({ color: 0x24353e, width: 5 })
        .roundRect(point[0] * TILE + 3, point[1] * TILE + 3, TILE - 6, TILE - 6, 6)
        .stroke({ color, width: 3 });
  }
  for (const victim of props.victims ?? []) {
    const x = victim.position[0] * TILE + 24,
      y = victim.position[1] * TILE + 24;
    if (victim.status === 'transporting') continue;
    const color =
      victim.status === 'rescued'
        ? 0x2e8963
        : victim.status === 'unreachable'
          ? 0x687687
          : victim.severity === 'critical'
            ? 0xc83c45
            : 0x9d521b;
    g.circle(x, y, 15)
      .fill({ color, alpha: 0.22 })
      .circle(x, y, 10.5)
      .fill(color)
      .stroke({ color: 0xfff6e8, width: 2 });
    if (victim.status === 'rescued') {
      g.moveTo(x - 4, y)
        .lineTo(x - 1, y + 3)
        .lineTo(x + 5, y - 4)
        .stroke({ color: 0xffffff, width: 2, cap: 'round' });
    } else {
      g.circle(x, y - 3, 2.5)
        .fill(0xfff6e8)
        .roundRect(x - 3.5, y + 0.7, 7, 5, 2)
        .fill(0xfff6e8);
    }
  }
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
  const [hover, setHover] = useState<Point>();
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
      // Side-by-side maps share Pixi's texture pool. Release this map's renderer only.
      app.destroy({ removeView: true, releaseGlobalResources: false }, { children: true });
    };
    app
      .init({
        resizeTo: container,
        background: 0xdce1ca,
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
        const markers = new Graphics();
        const names = new Container();
        const ground = new Graphics(),
          overlay = new Graphics(),
          units = new Container(),
          labels = new Container();
        map.addChild(ground, overlay, hazards, units, markers, labels, names);
        app.stage.addChild(map);
        const vehicles = new Map<string, { sprite: Graphics; title: Text; target: Point }>();
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        let tiles: Terrain[][] | undefined, previous: MapProps | undefined;
        let lines = false;
        let previousCosts: MapProps['costs'];
        let fireCells: Point[] = [];
        let floodCells: Point[] = [];
        let debrisCells: Point[] = [];
        let camera: { x: number; y: number; scale: number } | undefined;
        const caption = (
          parent: Container,
          label: string,
          x: number,
          y: number,
          tint = 0x24353e,
          size = 9,
        ) => {
          const text = new Text({
            text: label,
            style: {
              fontFamily: 'Inter, sans-serif',
              fontSize: size,
              fontWeight: '700',
              fill: tint,
              stroke: { color: 0xfaf6e9, width: 2.5 },
            },
          });
          text.anchor.set(0.5);
          text.position.set(x, y);
          parent.addChild(text);
        };
        app.ticker.add((ticker) => {
          const data = latest.current;
          const view = frame.current;
          const width = data.grid[0].length * TILE,
            height = data.grid.length * TILE;
          const followed = data.vehicles?.find((unit) => unit.id === data.follow);
          const sprite = followed ? vehicles.get(followed.id)?.sprite : undefined;
          const ideal =
            Math.min((app.screen.width - 30) / width, (app.screen.height - 30) / height) *
            view.zoom *
            (followed ? 1.55 : 1);
          if (ideal <= 0) return;
          const targetX = app.screen.width / 2 - (sprite?.x ?? width / 2) * ideal + view.pan.x;
          const targetY = app.screen.height / 2 - (sprite?.y ?? height / 2) * ideal + view.pan.y;
          const ease = reduced || drag.current ? 1 : 0.2;
          camera ??= { x: targetX, y: targetY, scale: ideal };
          camera.x += (targetX - camera.x) * ease;
          camera.y += (targetY - camera.y) * ease;
          camera.scale += (ideal - camera.scale) * ease;
          transform.current = camera;
          map.position.set(camera.x, camera.y);
          map.scale.set(camera.scale);
          if (tiles !== data.grid || lines !== view.grid || previousCosts !== data.costs) {
            drawGround(ground, data.grid, view.grid);
            for (const child of labels.removeChildren()) child.destroy();
            for (const [y, row] of data.grid.entries())
              for (const [x, terrain] of row.entries()) {
                const px = x * TILE,
                  py = y * TILE;
                const cost = data.costs?.[terrain] ?? terrainCosts[terrain];
                if (view.grid && data.grid.length * data.grid[0].length <= 650) {
                  caption(labels, `${x},${y}`, px + 24, py + 12, 0x27343e, 8);
                  caption(
                    labels,
                    cost === undefined ? '×' : String(cost),
                    px + 24,
                    py + 29,
                    0x1e3344,
                    12,
                  );
                } else {
                  const facility = { hospital: 'HOSPITAL', station: 'FIRE', center: 'RESCUE' }[
                    terrain as 'hospital' | 'station' | 'center'
                  ];
                  if (facility) caption(labels, facility, px + 24, py + 41, 0x243c46, 7);
                }
              }
            tiles = data.grid;
            lines = view.grid;
            previousCosts = data.costs;
          }
          const beat = reduced ? 0 : performance.now() / 350;
          if (previous !== data) {
            fireCells = (data.incidents ?? [])
              .filter((incident) => incident.kind === 'fire')
              .map((incident) => incident.position);
            floodCells = (data.incidents ?? [])
              .filter((incident) => incident.kind === 'flood')
              .map((incident) => incident.position);
            debrisCells = (data.incidents ?? [])
              .filter((incident) => incident.kind === 'collapse')
              .map((incident) => incident.position);
          }
          hazards.clear();
          for (const [x, y] of fireCells) {
            const cx = x * TILE + 23,
              cy = y * TILE + 23,
              phase = Math.sin(beat + x);
            hazards
              .circle(cx + 3, cy - 9 - phase * 3, 9)
              .fill({ color: 0x49535b, alpha: 0.38 })
              .circle(cx + 8, cy - 19 - phase * 3, 7)
              .fill({ color: 0x6d757a, alpha: 0.22 })
              .poly([
                cx - 10,
                cy + 9,
                cx - 5,
                cy - 4,
                cx,
                cy - 13 - phase * 3,
                cx + 4,
                cy - 5,
                cx + 11,
                cy + 9,
              ])
              .fill(0xed623e)
              .poly([cx - 5, cy + 9, cx, cy - 4, cx + 5, cy + 9])
              .fill(0xffd675);
          }
          for (const [x, y] of floodCells) {
            const px = x * TILE,
              py = y * TILE;
            hazards
              .moveTo(px + 6, py + 18 + Math.sin(beat) * 3)
              .lineTo(px + 42, py + 18 + Math.sin(beat) * 3)
              .moveTo(px + 9, py + 31 + Math.cos(beat) * 3)
              .lineTo(px + 38, py + 31 + Math.cos(beat) * 3)
              .stroke({ color: 0xd6f3ec, width: 2, alpha: 0.8 });
          }
          for (const [x, y] of debrisCells) {
            const px = x * TILE + 24,
              py = y * TILE + 24;
            hazards
              .poly([px - 17, py + 8, px - 8, py - 10, px + 7, py - 7, px + 15, py + 8])
              .fill(0x887f78)
              .poly([px - 18, py + 6, px - 2, py + 3, px - 8, py + 14])
              .fill(0xb9a28e)
              .poly([px - 4, py + 1, px + 9, py - 9, px + 19, py - 1, px + 12, py + 10])
              .fill(0xb89a84);
          }
          markers.clear();
          for (const victim of data.victims ?? []) {
            if (!victim.status || victim.status === 'pending' || victim.status === 'assigned') {
              markers
                .circle(
                  victim.position[0] * TILE + 24,
                  victim.position[1] * TILE + 24,
                  13 + Math.sin(beat) * 2,
                )
                .stroke({ color: 0xf8e5c9, width: 1.1, alpha: 0.65 });
            }
          }
          if (previous !== data) {
            drawOverlay(overlay, data);
            for (const child of names.removeChildren()) child.destroy();
            if (!data.compact && data.grid.length <= 24)
              for (const victim of data.victims ?? []) {
                if (victim.status !== 'transporting')
                  caption(
                    names,
                    victim.id.replace('victim_', 'V'),
                    victim.position[0] * TILE + 24,
                    victim.position[1] * TILE + 39,
                    victim.status === 'rescued' ? 0x236c45 : 0x79352d,
                    9,
                  );
              }
            for (const [id, { sprite, title }] of vehicles) {
              if (!data.vehicles?.some((unit) => unit.id === id)) {
                sprite.destroy();
                title.destroy();
                vehicles.delete(id);
              }
            }
            previous = data;
          }
          for (const unit of data.vehicles ?? []) {
            const tx = unit.position[0] * TILE + 24,
              ty = unit.position[1] * TILE + 24;
            let entry = vehicles.get(unit.id);
            if (!entry) {
              const sprite = new Graphics();
              drawVehicle(sprite, unit);
              sprite.position.set(tx, ty);
              const title = new Text({
                text: unit.id.replace(/^unit_/, 'U').replaceAll('_', ' '),
                style: {
                  fontFamily: 'Inter, sans-serif',
                  fontSize: 8,
                  fontWeight: '700',
                  fill: 0x263f4c,
                  stroke: { color: 0xfff6e6, width: 2.5 },
                },
              });
              title.anchor.set(0.5);
              title.visible = !data.compact;
              map.addChild(title);
              entry = { sprite, title, target: unit.position };
              vehicles.set(unit.id, entry);
              units.addChild(sprite);
            } else if (!same(entry.target, unit.position)) {
              entry.sprite.rotation = Math.atan2(
                unit.position[1] - entry.target[1],
                unit.position[0] - entry.target[0],
              );
              // Finish the last cardinal move before turning. Snap to the authoritative cell
              // after a reset or when the browser receives a discontinuous update.
              const distance =
                Math.abs(entry.target[0] - unit.position[0]) +
                Math.abs(entry.target[1] - unit.position[1]);
              entry.sprite.position.set(
                distance === 1 ? entry.target[0] * TILE + 24 : tx,
                distance === 1 ? entry.target[1] * TILE + 24 : ty,
              );
              entry.target = unit.position;
            }
            const { sprite, title } = entry;
            const blend = reduced ? 1 : Math.min(1, ticker.deltaTime * 0.22);
            sprite.position.set(sprite.x + (tx - sprite.x) * blend, sprite.y + (ty - sprite.y) * blend);
            title.position.set(sprite.x, sprite.y + 15);
            if (unit.tasks?.length) {
              const flash = Math.sin(beat * 3) > 0;
              markers
                .roundRect(sprite.x - 5, sprite.y - 3, 5, 4, 1)
                .fill(flash ? 0xfc5549 : 0xc72c41)
                .roundRect(sprite.x + 1, sprite.y - 3, 5, 4, 1)
                .fill(flash ? 0x406aaf : 0x69c4ff);
            }
            if (unit.id === data.follow || same(unit.position, data.selected))
              markers.circle(sprite.x, sprite.y, 19).stroke({ color: 0x296886, width: 2 });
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
    <div className={`map-wrap ${props.compact ? 'compact-map' : ''} ${props.tall ? 'tall-map' : ''}`}>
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
          if (!start) {
            const bounds = event.currentTarget.getBoundingClientRect();
            const { x, y, scale } = transform.current;
            const point: Point = [
              Math.floor((event.clientX - bounds.left - x) / scale / TILE),
              Math.floor((event.clientY - bounds.top - y) / scale / TILE),
            ];
            if (props.grid[point[1]]?.[point[0]])
              setHover((previous) => (same(previous, point) ? previous : point));
            else setHover(undefined);
            return;
          }
          const dx = event.clientX - start.x,
            dy = event.clientY - start.y;
          if (Math.abs(dx) + Math.abs(dy) > 5 || start.moved) {
            start.moved = true;
            setDragging(true);
            setPan({ x: start.offsetX + dx, y: start.offsetY + dy });
          }
        }}
        onPointerLeave={() => setHover(undefined)}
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
                  x={x * TILE}
                  y={y * TILE}
                  width={TILE - 1}
                  height={TILE - 1}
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
              { points: props.frontier, color: '#8751cf' },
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
                points={path.map(([x, y]) => `${x * TILE + 24},${y * TILE + 24}`).join(' ')}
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
                  cx={v.position[0] * TILE + 24}
                  cy={v.position[1] * TILE + 24}
                  r={7}
                  fill="#ff6774"
                />
              ))}
            {props.vehicles?.map((v) => (
              <rect
                key={v.id}
                x={v.position[0] * TILE + 11}
                y={v.position[1] * TILE + 14}
                width={18}
                height={12}
                rx={3}
                fill="#5ce5e5"
              />
            ))}
          </svg>
        )}
      </div>
      {props.tall && (zoom > 1.1 || props.follow || props.grid[0].length >= 28) && (
        <svg
          className="city-minimap"
          role="img"
          aria-label="Map overview"
          viewBox={`0 0 ${props.grid[0].length} ${props.grid.length}`}
        >
          {props.grid.flatMap((row, y) =>
            row.map((terrain, x) => (
              <rect
                key={`${x}-${y}`}
                x={x}
                y={y}
                width={1}
                height={1}
                fill={`#${palette[terrain].toString(16).padStart(6, '0')}`}
              />
            )),
          )}
          {props.vehicles?.map((unit) => (
            <circle
              key={unit.id}
              cx={unit.position[0] + 0.5}
              cy={unit.position[1] + 0.5}
              r={unit.id === props.follow ? 0.46 : 0.28}
              fill="#fff3dc"
              stroke="#b74d29"
              strokeWidth=".18"
            />
          ))}
        </svg>
      )}
      {hover && !props.compact && !dragging && (
        <div className="map-coordinate">
          {props.vehicles?.find((unit) => same(unit.position, hover))?.id ??
            props.victims?.find((victim) => same(victim.position, hover))?.id ??
            props.grid[hover[1]]?.[hover[0]]}
          {' · '}
          {hover.join(', ')}
        </div>
      )}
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

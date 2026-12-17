import type { Graphics } from 'pixi.js';
import type { Terrain, Vehicle } from './types';

export const TILE = 48;
export const palette: Record<Terrain, number> = {
  road: 0x52616a,
  congested: 0x8c7356,
  damaged: 0x765c55,
  danger: 0x984e41,
  blocked: 0x995545,
  building: 0xd4bda2,
  commercial: 0xaab8bd,
  water: 0x6aa6be,
  park: 0xa8c485,
  hospital: 0xf5eddb,
  station: 0xde7e60,
  center: 0x829eb2,
  bridge: 0x586b75,
};
const streets = new Set<Terrain>(['road', 'congested', 'damaged', 'danger', 'blocked', 'bridge']);
const directions = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
const asphalt = 0x536069;

function tree(g: Graphics, x: number, y: number, size: number) {
  g.ellipse(x + 3, y + 4, size + 1, size * 0.7).fill({ color: 0x374d37, alpha: 0.22 });
  g.circle(x, y, size)
    .fill(0x629660)
    .circle(x - 2, y - 2, size * 0.67)
    .fill(0x8cb66e);
}

function house(g: Graphics, x: number, y: number, variation: number) {
  const roof = [0xb86d52, 0x778b96, 0xd0a467, 0x7c8978][variation % 4];
  g.roundRect(x + 3, y + 3, 42, 42, 3).fill(0xc9d3a7);
  const w = variation % 3 === 0 ? 30 : 33;
  const h = variation % 3 === 0 ? 26 : 22;
  g.roundRect(x + 10, y + 12, w, h, 2).fill({ color: 0x273630, alpha: 0.34 });
  g.roundRect(x + 6, y + 7, w, h, 2)
    .fill(0xece3d0)
    .stroke({ color: 0x737569, width: 0.7 });
  g.poly([
    x + 4,
    y + 9,
    x + 6 + w / 2,
    y + 4,
    x + 8 + w,
    y + 9,
    x + 6 + w,
    y + 7 + h,
    x + 6,
    y + 7 + h,
  ]).fill(roof);
  g.moveTo(x + 6 + w / 2, y + 5)
    .lineTo(x + 6 + w / 2, y + 7 + h)
    .stroke({ color: 0xf9e4c4, width: 1, alpha: 0.65 });
  g.rect(x + 8, y + 11, 3, h - 6).fill({ color: 0x262e33, alpha: 0.16 });
  g.rect(x + 13, y + 13, 5, 3)
    .fill(0xefdcb9)
    .rect(x + 27, y + 17, 5, 3)
    .fill(0xefdcb9);
  g.rect(x + 19, y + 7 + h, 6, 11).fill(0xdccdb0);
  tree(g, x + 7, y + 37, 4);
}

function complex(g: Graphics, x: number, y: number, terrain: Terrain, variant: number) {
  const roof = palette[terrain];
  const facility = terrain === 'hospital' || terrain === 'station' || terrain === 'center';
  g.roundRect(x + 2, y + 2, 44, 44, 3).fill(facility ? 0xd7d9c6 : 0xc8cdc4);
  g.roundRect(x + 7, y + 8, 36, 34, 2).fill({ color: 0x23343a, alpha: 0.28 });
  g.roundRect(x + 4, y + 4, 35 + (variant % 2), 31, 2)
    .fill(roof)
    .stroke({ color: 0x687b7f, width: 1 });
  g.roundRect(x + 7, y + 7, 29, 24, 2).fill({ color: 0xffffff, alpha: 0.18 });
  g.rect(x + 6, y + 34, 32, 6).fill(0xe3dcca);
  for (let i = 0; i < 4; i++) g.rect(x + 8 + i * 7, y + 32, 4, 4).fill(0x577988);
  if (terrain === 'hospital') {
    g.circle(x + 22, y + 18, 8)
      .fill(0xc4594f)
      .rect(x + 20, y + 13, 4, 10)
      .fill(0xffffff)
      .rect(x + 17, y + 16, 10, 4)
      .fill(0xffffff);
  } else if (terrain === 'station') {
    for (let i = 0; i < 3; i++)
      g.roundRect(x + 7 + i * 10, y + 15, 8, 13, 1)
        .fill(0xf5d7a6)
        .rect(x + 8 + i * 10, y + 24, 6, 3)
        .fill(0xa65745);
  } else if (terrain === 'center') {
    g.circle(x + 22, y + 18, 8)
      .fill(0x356783)
      .poly([x + 22, y + 12, x + 27, y + 21, x + 17, y + 21])
      .fill(0xe9ece5);
  } else {
    g.rect(x + 9, y + 10, 22, 4).fill(variant % 2 ? 0x729fa9 : 0xd2dcdc);
    g.rect(x + 11, y + 18, 8, 7)
      .fill(0x73878d)
      .rect(x + 22, y + 19, 8, 5)
      .fill(0x87979a);
  }
}

export function drawGround(g: Graphics, grid: Terrain[][], educational: boolean) {
  g.clear();
  for (const [y, row] of grid.entries())
    for (const [x, kind] of row.entries()) {
      const l = x * TILE,
        t = y * TILE,
        cx = l + 24,
        cy = t + 24,
        variant = (x * 17 + y * 29) % 19;
      g.rect(l, t, TILE, TILE).fill(0xd4d9bd);
      if (educational) {
        g.rect(l, t, TILE, TILE)
          .fill(
            streets.has(kind)
              ? palette[kind]
              : ['water', 'building', 'commercial'].includes(kind)
                ? 0x304047
                : 0xc7d2ba,
          )
          .stroke({ color: 0xf1f0d9, width: 0.6, alpha: 0.64 });
        if (['water', 'building', 'commercial', 'blocked'].includes(kind))
          g.moveTo(l + 6, t + 37)
            .lineTo(l + 37, t + 6)
            .moveTo(l + 17, t + 42)
            .lineTo(l + 42, t + 17)
            .stroke({ color: 0x91a0a0, width: 2, alpha: 0.35 });
        continue;
      }
      if (streets.has(kind)) {
        const mask = directions.map(([dx, dy]) => streets.has(grid[y + dy]?.[x + dx]));
        const fill = kind === 'road' ? asphalt : palette[kind];
        g.roundRect(l + 7, t + 7, 34, 34, 5).fill(0xe7d9b8);
        g.roundRect(l + 10, t + 10, 28, 28, 3).fill(fill);
        mask.forEach((connected, i) => {
          if (!connected) return;
          const [dx, dy] = directions[i];
          const aX = l + (dx < 0 ? 0 : dx > 0 ? 24 : 7),
            aY = t + (dy < 0 ? 0 : dy > 0 ? 24 : 7);
          g.rect(aX, aY, dx ? 24 : 34, dy ? 24 : 34).fill(0xe2d5b9);
          g.rect(aX + (dx ? 0 : 3), aY + (dy ? 0 : 3), dx ? 24 : 28, dy ? 24 : 28).fill(fill);
          if (mask.filter(Boolean).length === 4 && (x + y) % 3 === 0) {
            for (let stripe = -9; stripe <= 9; stripe += 6) {
              if (dx) g.rect(cx + dx * 16 - 2, cy + stripe, 5, 2).fill(0xdfdfce);
              else g.rect(cx + stripe, cy + dy * 16 - 2, 2, 5).fill(0xdfdfce);
            }
          } else {
            g.moveTo(cx + dx * 9, cy + dy * 9)
              .lineTo(cx + dx * 15, cy + dy * 15)
              .moveTo(cx + dx * 19, cy + dy * 19)
              .lineTo(cx + dx * 23, cy + dy * 23)
              .stroke({ color: 0xe9d9a3, width: 1, alpha: 0.8 });
          }
        });
        if (kind === 'blocked') {
          g.roundRect(l + 11, t + 16, 27, 17, 2).fill(0x492d27);
          g.rect(l + 12, t + 21, 25, 7).fill(0xf7c76c);
          for (let i = 0; i < 5; i++)
            g.moveTo(l + 12 + i * 5, t + 27)
              .lineTo(l + 16 + i * 5, t + 21)
              .stroke({ color: 0x75432f, width: 2 });
        }
        if (kind === 'damaged')
          g.moveTo(l + 11, t + 14)
            .lineTo(l + 22, t + 23)
            .lineTo(l + 18, t + 28)
            .lineTo(l + 36, t + 36)
            .moveTo(l + 22, t + 23)
            .lineTo(l + 32, t + 16)
            .stroke({ color: 0x382934, width: 2 });
        if (kind === 'congested')
          g.roundRect(l + 14, t + 12, 9, 6, 2)
            .fill(0xd3c59e)
            .roundRect(l + 25, t + 31, 9, 6, 2)
            .fill(0xd0a86b);
        if (kind === 'bridge')
          g.moveTo(l + 1, t + 9)
            .lineTo(l + 47, t + 9)
            .moveTo(l + 1, t + 39)
            .lineTo(l + 47, t + 39)
            .stroke({ color: 0xe2c7a4, width: 2 });
      } else if (kind === 'water') {
        g.rect(l, t, 48, 48).fill(palette.water);
        for (let i = 0; i < 3; i++)
          g.moveTo(l + 5 + i * 3, t + 11 + i * 12)
            .quadraticCurveTo(l + 15 + i * 3, t + 8 + i * 12, l + 26 + i * 3, t + 11 + i * 12)
            .stroke({ color: 0xb3d6d7, width: 1, alpha: 0.64 });
      } else if (kind === 'park') {
        g.rect(l, t, 48, 48).fill(palette.park);
        g.moveTo(l, t + 36)
          .quadraticCurveTo(l + 15, t + 24, l + 44, t + 10)
          .stroke({ color: 0xe2d9a8, width: 4 });
        tree(g, l + 12, t + 13, 7);
        tree(g, l + 31, t + 30, 8);
        tree(g, l + 39, t + 38, 5);
      } else if (kind === 'building' && variant % 4 !== 0) {
        house(g, l, t, variant);
      } else {
        complex(g, l, t, kind === 'building' ? 'commercial' : kind, variant);
      }
    }
}

export function drawVehicle(sprite: Graphics, unit: Vehicle) {
  const fire = unit.kind === 'firetruck',
    ambulance = unit.kind === 'ambulance';
  const body = fire ? 0xd84f38 : ambulance ? 0xfffcf2 : 0xf4ac52;
  const length = fire ? 33 : 28;
  sprite
    .clear()
    .roundRect(-length / 2 + 2, -8 + 2, length, 18, 5)
    .fill({ color: 0x162b32, alpha: 0.45 });
  for (const x of [-length / 2 + 4, length / 2 - 8])
    for (const y of [-10, 7]) sprite.roundRect(x, y, 6, 4, 1).fill(0x243238);
  sprite
    .roundRect(-length / 2, -8, length, 16, 4)
    .fill(body)
    .stroke({ color: 0x253b42, width: 1.3 });
  sprite.roundRect(length / 2 - 9, -6, 5, 12, 2).fill(0x426472);
  sprite
    .rect(length / 2 - 2, -6, 2, 3)
    .fill(0xfff1a8)
    .rect(length / 2 - 2, 3, 2, 3)
    .fill(0xfff1a8);
  if (ambulance) {
    sprite.rect(-13, -7, 15, 2).fill(0xcc5042).rect(-13, 5, 15, 2).fill(0xcc5042);
    sprite.rect(-8, -4, 3, 8).fill(0xd34e41).rect(-10, -1, 7, 2).fill(0xd34e41);
  } else if (fire) {
    sprite.rect(-14, -5, 15, 10).fill(0xe7b782);
    for (let x = -12; x <= 0; x += 3) sprite.rect(x, -4, 1, 8).fill(0x89564f);
  } else {
    sprite
      .rect(-11, -4, 10, 8)
      .fill(0xf8d98c)
      .moveTo(-11, 4)
      .lineTo(-3, -4)
      .stroke({ color: 0x324d57, width: 2 });
  }
}

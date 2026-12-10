#!/usr/bin/env node
// Deterministic coordinate & hotspot yaw calculator for 2D Floorplan + Flowchart + 360° Tour.
// Zero external dependencies; reads a JSON spec file and prints shell.js, layout.json, and tourData.js values.
//
// Usage:
//   node .agents/skills/floorplan-flow-360-builder/scripts/calc-tour-coords.mjs --help
//   node .agents/skills/floorplan-flow-360-builder/scripts/calc-tour-coords.mjs floor-spec.json

import { readFileSync } from 'node:fs';
import path from 'node:path';

const HELP = `Usage:
  node calc-tour-coords.mjs <spec.json>

Input JSON format:
{
  "image": "/panos/floor1.jpg",
  "imageW": 1600,
  "imageH": 1590,
  "originPx": [850, 810],
  "pxPerMeterRaw": 40,
  "shellScale": 1.75,
  "outlinePx": [[605, 42, "g"], [1565, 42, "g"]],
  "roomsPx": [
    { "id": "lab-a", "px": 632, "py": 1118, "rot": 45 }
  ],
  "nodes360": [
    {
      "id": "tram-a",
      "roomId": "lab-a",
      "px": 400,
      "py": 350,
      "heading": 45,
      "targets": ["tram-b"]
    },
    {
      "id": "tram-b",
      "roomId": "studio-b",
      "px": 1120,
      "py": 620,
      "heading": 180,
      "targets": ["tram-a"]
    }
  ]
}
`;

const r2 = (n) => Math.round(n * 100) / 100;
const r4 = (n) => Math.round(n * 10000) / 10000;

export function normDeg(d) {
  const a = ((d % 360) + 360) % 360;
  return a > 180 ? a - 360 : a;
}

export function bearingOnMap(a, b, aspect) {
  const dx = (b.x - a.x) * aspect;
  const dy = b.y - a.y;
  return (Math.atan2(dx, -dy) * 180) / Math.PI;
}

export function computeTourCoordinates(spec) {
  const imageW = Number(spec.imageW);
  const imageH = Number(spec.imageH);
  const [cx, cy] = spec.originPx ?? [imageW / 2, imageH / 2];
  const pxPerM = Number(spec.pxPerMeterRaw ?? 40);
  const scale = Number(spec.shellScale ?? 1);
  if (!(imageW > 0 && imageH > 0 && pxPerM > 0 && scale > 0)) {
    throw new Error('imageW, imageH, pxPerMeterRaw, and shellScale must be positive numbers');
  }

  const aspect = imageW / imageH;
  const unscaledP = (px, py) => [r4((px - cx) / pxPerM), r4((py - cy) / pxPerM)];
  const worldP = (px, py) => [r2(((px - cx) / pxPerM) * scale), r2(((py - cy) / pxPerM) * scale)];
  const mapPct = (px, py) => ({ x: r2((px / imageW) * 100), y: r2((py / imageH) * 100) });

  const plan = {
    image: spec.image ?? null,
    imageW,
    imageH,
    pxPerMeter: r4(pxPerM / scale),
    offsetX: r4(-(cx / pxPerM) * scale),
    offsetZ: r4(-(cy / pxPerM) * scale),
    rotation: Number(spec.rotation ?? 0),
  };

  const walkableUnscaled = (spec.outlinePx ?? []).map(([px, py]) => unscaledP(px, py));

  const roomsWorld = (spec.roomsPx ?? []).map((r) => {
    const [x, z] = worldP(r.px, r.py);
    const rot = Number(r.rot ?? 0);
    return {
      id: r.id,
      x,
      z,
      rot,
      localWallWorldAzimuths: {
        N: ((rot % 360) + 360) % 360,
        E: (((rot + 90) % 360) + 360) % 360,
        S: (((rot + 180) % 360) + 360) % 360,
        W: (((rot + 270) % 360) + 360) % 360,
      },
    };
  });

  const nodeMap = new Map();
  for (const n of spec.nodes360 ?? []) {
    nodeMap.set(n.id, { ...n, mapPos: mapPct(n.px, n.py) });
  }

  const nodes360 = [...nodeMap.values()].map((n) => {
    const heading = typeof n.heading === 'number' ? n.heading : null;
    const hotspots = (n.targets ?? []).map((targetId) => {
      const target = nodeMap.get(targetId);
      if (!target) return { targetId, error: 'Unknown targetId' };
      const bearing = r2(bearingOnMap(n.mapPos, target.mapPos, aspect));
      const yaw = heading != null ? r2(normDeg(bearing - heading)) : 0;
      return { targetId, bearingDeg: bearing, autoYawDeg: yaw, pitch: -8 };
    });
    const cubemapFaceAzimuths = heading != null
      ? {
          pano_f: ((heading % 360) + 360) % 360,
          pano_r: (((heading + 90) % 360) + 360) % 360,
          pano_b: (((heading + 180) % 360) + 360) % 360,
          pano_l: (((heading + 270) % 360) + 360) % 360,
        }
      : null;
    return {
      id: n.id,
      roomId: n.roomId ?? null,
      mapPos: n.mapPos,
      heading,
      cubemapFaceAzimuths,
      hotspots,
    };
  });

  return {
    shellScale: scale,
    aspect: r4(aspect),
    layoutPlan: plan,
    shellWalkableUnscaled: walkableUnscaled,
    layoutRoomsWorld: roomsWorld,
    tour360Nodes: nodes360,
  };
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
if (isCli) {
  const arg = process.argv[2];
  if (!arg || arg === '--help' || arg === '-h') {
    process.stdout.write(HELP);
    process.exit(0);
  }
  const raw = JSON.parse(readFileSync(path.resolve(arg), 'utf8').replace(/^\uFEFF/, ''));
  process.stdout.write(`${JSON.stringify(computeTourCoordinates(raw), null, 2)}\n`);
}

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildUmtCampusExterior } from '../../public/floors/_lib/umt-campus-exterior.js';
import { countTriangles } from '../../lib/rooms/contract.js';
import { disposeTree } from '../../lib/rooms/dispose.js';

describe('UMT realistic campus exterior', () => {
  it('builds all signature architectural sections, UMT signs, and stays well within polygon budget', () => {
    const built = buildUmtCampusExterior(THREE);
    expect(built?.group).toBeTruthy();

    const expectedNames = [
      'Campus_Ground',
      'Campus_Entrance_Wall',
      'Campus_Gate_Palms',
      'Campus_Event_Gate',
      'Campus_Guardhouse',
      'Campus_Courtyard_Trees',
      'Podium_Floor1_Facade',
      'Podium_Hanging_Garden',
      'Tower_StairCore_NW',
      'Tower_ServiceCore_SE',
      'Tower_Facade_F2',
      'Tower_Facade_F5',
      'Tower_Facade_F9',
      'Rooftop_UMT_Crown',
      'UMT_Rooftop_Sign',
      'Letter_U',
      'Letter_M',
      'Letter_T',
    ];

    for (const name of expectedNames) {
      expect(built.group.getObjectByName(name), `Thiếu nhóm/vật thể ${name}`).toBeTruthy();
    }

    const tris = countTriangles(built.group);
    expect(tris).toBeGreaterThan(2000);
    expect(tris).toBeLessThan(100000);

    expect(() => disposeTree(built.group)).not.toThrow();
  });
});

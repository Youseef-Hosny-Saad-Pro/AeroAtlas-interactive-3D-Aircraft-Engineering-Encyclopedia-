import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  flattenManifest,
  findNodeById,
  getAncestorIds,
  getSubtreeIds,
  countGeometryComponents,
} from './treeUtils';
import { searchRecords } from './databaseManager';
import type { AircraftManifest, EngineeringRecord } from './types';

const manifestPath = path.resolve(process.cwd(), 'src/aircraft/A220/aircraft.manifest.json');
const manifest: AircraftManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));

test('manifest contains valid root and unique component IDs', () => {
  const flat = flattenManifest(manifest.root);
  const ids = flat.map((n) => n.id);
  const unique = new Set(ids);
  assert.equal(ids.length, unique.size, 'All component IDs must be unique');
  assert.ok(countGeometryComponents(manifest.root) >= 28, 'Should have 28+ modular geometry components');
});

test('every geometry_key and data_key in manifest resolves to real files on disk', () => {
  const flat = flattenManifest(manifest.root);
  for (const node of flat) {
    if (node.geometry_key) {
      const geoPath = path.resolve(process.cwd(), `src/aircraft/A220/${node.geometry_key}.geometry.js`);
      assert.ok(fs.existsSync(geoPath), `Missing geometry module: ${geoPath}`);
    }
    if (node.data_key) {
      const dataPath = path.resolve(process.cwd(), `src/aircraft/A220/${node.data_key}.data.json`);
      assert.ok(fs.existsSync(dataPath), `Missing data JSON: ${dataPath}`);
      const record = JSON.parse(fs.readFileSync(dataPath, 'utf-8')) as EngineeringRecord;
      assert.equal(record.component_id, node.id, `Component ID mismatch for ${node.id}`);
    }
  }
});

test('getAncestorIds expands the full hierarchy path to FEMB and Fitting R1', () => {
  assert.deepEqual(getAncestorIds(manifest.root, 'PROP-PYLON-L-FEMB'), [
    'ACFT-A220',
    'PROP-ROOT',
    'PROP-PYLON-L',
    'PROP-PYLON-L-TBOX',
  ]);
  assert.deepEqual(getAncestorIds(manifest.root, 'PROP-PYLON-L-FIT-R1'), [
    'ACFT-A220',
    'PROP-ROOT',
    'PROP-PYLON-L',
    'PROP-PYLON-L-TBOX',
  ]);
});

test('getSubtreeIds returns Torque Box and all 16 children', () => {
  const ids = getSubtreeIds(manifest.root, 'PROP-PYLON-L-TBOX');
  assert.equal(ids.length, 17);
  assert.ok(ids.includes('PROP-PYLON-L-AEMB'));
  assert.ok(ids.includes('PROP-PYLON-L-LINK-R78'));
  assert.ok(findNodeById(manifest.root, 'PROP-PYLON-L-FCSB'));
});

test('searchRecords ranks exact component ID and terminology matches first', () => {
  const records = new Map<string, EngineeringRecord>();
  for (const node of flattenManifest(manifest.root)) {
    if (!node.data_key) continue;
    const dataPath = path.resolve(process.cwd(), `src/aircraft/A220/${node.data_key}.data.json`);
    records.set(node.id, JSON.parse(fs.readFileSync(dataPath, 'utf-8')) as EngineeringRecord);
  }
  const r1 = searchRecords(records, 'R1');
  assert.ok(r1.length > 0);
  assert.equal(r1[0].component_id, 'PROP-PYLON-L-FIT-R1');

  const femb = searchRecords(records, 'FEMB');
  assert.ok(femb.length > 0);
  assert.equal(femb[0].component_id, 'PROP-PYLON-L-FEMB');

  const ti = searchRecords(records, 'Titanium');
  assert.ok(ti.length >= 5);
});

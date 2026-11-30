import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const embedded = index.match(/const CLOSET_B64="([^"]+)"/);
assert.ok(embedded, 'embedded Closet Builder payload must exist');
const closet = Buffer.from(embedded[1], 'base64').toString('utf8');
const start = closet.indexOf("const TAFISA_DEFAULT='L175-C';");
const end = closet.indexOf('const clone=', start);
assert.ok(start >= 0 && end > start, 'panel material source block must be extractable');
const block = closet.slice(start, end);

function loadCatalog() {
  return new Function(
    "const state={doc:{settings:{materialCode:'L175-C'}}};" +
    "const esc=s=>String(s??'');" +
    block +
    ";return {TAFISA_DEFAULT,TAFISA_MATERIALS,TAFISA_CATALOG_EXTRA,ARAUCO_MATERIALS,FINSA_MATERIALS,PANEL_MATERIALS,panelMaterial,validPanelMaterialCode,validTafisaCode,materialOptions};"
  )();
}

test('panel catalog preserves legacy Tafisa default and expands to three manufacturers', () => {
  const c = loadCatalog();
  assert.equal(c.TAFISA_DEFAULT, 'L175-C');
  assert.equal(c.panelMaterial('L175-C').name, 'White');
  assert.equal(c.panelMaterial('__missing__').code, 'L175-C');
  assert.ok(c.validPanelMaterialCode('L175-C'));
  assert.ok(c.PANEL_MATERIALS.length >= 500, 'expected broad manufacturer catalog');
  assert.deepEqual(new Set(c.PANEL_MATERIALS.map(m => m.manufacturer)), new Set(['Tafisa','ARAUCO','Finsa']));
});

test('panel catalog internal keys are unique and supplier metadata is present', () => {
  const c = loadCatalog();
  const keys = c.PANEL_MATERIALS.map(m => m.code);
  assert.equal(new Set(keys).size, keys.length, 'every saved material key must be unique');
  for (const m of c.PANEL_MATERIALS) {
    assert.ok(m.code && m.manufacturer && m.name && m.texture, JSON.stringify(m));
    assert.match(m.hex, /^#[0-9A-Fa-f]{6}$/);
  }
});

test('current ARAUCO, Tafisa and Finsa examples are selectable', () => {
  const c = loadCatalog();
  const kindred = c.PANEL_MATERIALS.find(m => m.manufacturer === 'ARAUCO' && m.productCode === 'WF483');
  const pioneer = c.PANEL_MATERIALS.find(m => m.manufacturer === 'Tafisa' && m.productCode === 'M2066-Q');
  const finsa = c.PANEL_MATERIALS.find(m => m.manufacturer === 'Finsa' && m.productCode === '716B' && m.texture === 'Fado');
  assert.equal(kindred?.name, 'Kindred');
  assert.equal(pioneer?.name, 'Pioneer');
  assert.equal(finsa?.name, 'Roble Vela');
  assert.ok(c.validPanelMaterialCode(kindred.code));
  assert.ok(c.validPanelMaterialCode(pioneer.code));
  assert.ok(c.validPanelMaterialCode(finsa.code));
});

test('Finsa designs can coexist in multiple finishes without key collisions', () => {
  const c = loadCatalog();
  const white = c.FINSA_MATERIALS.filter(m => m.productCode === '010' && m.name === 'Blanco Standard');
  assert.equal(white.length, 3);
  assert.deepEqual(new Set(white.map(m => m.texture)), new Set(['Liso','Soft III','Soft IV']));
  assert.equal(new Set(white.map(m => m.code)).size, 3);
});

test('properties material selector groups catalog by manufacturer', () => {
  const c = loadCatalog();
  const html = c.materialOptions('L175-C', false);
  assert.match(html, /<optgroup label="Tafisa">/);
  assert.match(html, /<optgroup label="ARAUCO">/);
  assert.match(html, /<optgroup label="Finsa">/);
  assert.match(html, /WF483 - Kindred/);
  assert.match(html, /716B - Roble Vela/);
});

test('Materials window exposes compact manufacturer filter and catalog search', () => {
  assert.match(closet, /id="panelManufacturer"/);
  assert.match(closet, /id="panelSearch"/);
  assert.match(closet, /id="panelCatalog"/);
  assert.match(closet, /id="applyPanelDefault"/);
  assert.match(closet, /setupPanelCatalogControls\(\)/);
});

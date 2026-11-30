import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const catalogSource=readFileSync(new URL('../materials-catalog.js',import.meta.url),'utf8');
const context=vm.createContext({window:{}});
vm.runInContext(catalogSource,context);
const catalog=context.window.SpaceMaterials;

const entry=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const closet=Buffer.from(entry.match(/const CLOSET_B64="([A-Za-z0-9+/=]+)";/)?.[1]||'','base64').toString();

test('manufacturer catalog imports Tafisa ARAUCO and Finsa with a stable white default',()=>{
  assert.ok(catalog);
  assert.ok(Array.isArray(catalog.materials));
  assert.ok(catalog.materials.length>=500,'expected a broad manufacturer catalog');
  const makers=new Set(catalog.materials.map(m=>m.manufacturer));
  assert.ok(makers.has('Tafisa'));
  assert.ok(makers.has('ARAUCO'));
  assert.ok(makers.has('Finsa'));
  const selected=catalog.materials.find(m=>m.id===catalog.defaultMaterialId);
  assert.ok(selected,'default material must exist');
  assert.equal(selected.manufacturer,'Tafisa');
  assert.match(selected.name,/white/i);
});

test('every imported material has the fields required by the picker and renderer',()=>{
  for(const material of catalog.materials){
    assert.ok(material.id);
    assert.ok(material.manufacturer);
    assert.ok(material.code);
    assert.ok(material.name);
    assert.ok(material.collection);
    assert.ok(material.texture);
    assert.ok(material.category);
    assert.ok(material.source);
  }
});

test('deployed embedded Closet Builder keeps advanced tools and exposes searchable material selection',()=>{
  assert.match(entry,/materials-catalog\.js/);
  assert.match(closet,/Standing POV/);
  assert.match(closet,/Layout Shuffle/);
  assert.match(closet,/Build Reveal/);
  assert.match(closet,/ROOM_MATERIALS/);
  assert.match(closet,/Material Selection/);
  assert.match(closet,/closetMaterialSearch/);
  assert.match(closet,/externalProductMaterials/);
  assert.match(closet,/canonicalMaterialCode/);
  assert.match(closet,/Tafisa/);
  assert.match(closet,/ARAUCO/);
  assert.match(closet,/Finsa/);
});

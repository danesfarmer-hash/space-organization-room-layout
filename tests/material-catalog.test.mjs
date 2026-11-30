import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const index=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const match=index.match(/const CLOSET_B64="([^"]+)";/);
assert.ok(match,'active index must embed CLOSET_B64');
const closet=Buffer.from(match[1],'base64').toString('utf8');
const rowsMatch=closet.match(/const MATERIAL_CATALOG_ROWS=`([\s\S]*?)`;/);
assert.ok(rowsMatch,'embedded Closet Builder must contain material catalog rows');
const rows=rowsMatch[1].trim().split('\n').map(line=>line.split('|'));
const byManufacturer=rows.reduce((out,row)=>(out[row[0]]=(out[row[0]]||0)+1,out),{});

test('manufacturer material catalog is embedded in active build',()=>{
  assert.equal(rows.length,590);
  assert.deepEqual(byManufacturer,{Tafisa:152,Arauco:80,Finsa:358});
  assert.ok(rows.some(r=>r[0]==='Tafisa'&&r[1]==='M2061-Q'&&r[2]==='Muse'));
  assert.ok(rows.some(r=>r[0]==='Arauco'&&r[1]==='WF468'&&r[2]==='Metro'));
  assert.ok(rows.some(r=>r[0]==='Finsa'&&r[1]==='325B'&&r[2]==='Roble Calima'));
});

test('material library UI supports search filters scope and direct apply',()=>{
  for(const marker of ['closetMaterialSearch','closetMaterialManufacturer','closetMaterialCollection','closetMaterialCategory','closetMaterialScope','closetMaterialGrid','renderClosetMaterialLibrary','applyCatalogMaterial']){
    assert.ok(closet.includes(marker),marker+' must exist');
  }
  assert.match(closet,/option value="closet">Entire closet/);
  assert.match(closet,/option value="run">Selected run/);
  assert.match(closet,/option value="section">Selected section/);
});

test('legacy Tafisa codes remain valid while new suppliers use namespaced ids',()=>{
  assert.match(closet,/const TAFISA_DEFAULT='L175-C'/);
  assert.match(closet,/manufacturer==='Tafisa'\?code:manufacturer\.toUpperCase\(\)\+'\:'/);
  assert.match(closet,/function normalizedMaterialCode/);
  assert.match(closet,/state\.doc\.settings\.materialCode=validTafisaCode/);
});

test('catalog source links and screen approximation disclosure are present',()=>{
  assert.ok(closet.includes('https://tafisa.ca/en/our-colours'));
  assert.ok(closet.includes('https://prism.na.arauco.com/prism/'));
  assert.ok(closet.includes('https://www.finsa.com/en/material-selector'));
  assert.ok(closet.includes('Swatch colors are screen approximations'));
});


test('embedded Closet Builder scripts parse as JavaScript',()=>{
  const scripts=[...closet.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  assert.ok(scripts.length>0,'expected embedded scripts');
  for(const [i,source] of scripts.entries())assert.doesNotThrow(()=>new vm.Script(source,{filename:'embedded-closet-'+i+'.js'}));
});

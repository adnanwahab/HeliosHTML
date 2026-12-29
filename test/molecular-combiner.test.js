import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ELEMENTS, COMPOUNDS, compoundsForPair, selectElement, formulaParts } from '../public/molecular-data.js';

describe('Molecular Combiner reference matching',()=>{
 it('does not pretend two element types determine a unique molecule',()=>{
  assert.deepEqual(compoundsForPair('H','O').map(c=>c.formula),['H2O','H2O2']);
  assert.deepEqual(compoundsForPair('O','H'),compoundsForPair('H','O'));
  assert.deepEqual(compoundsForPair('C','O').map(c=>c.formula),['CO','CO2']);
 });
 it('supports repeated elements and keeps ionic formula units distinct',()=>{
  assert.deepEqual(selectElement(selectElement([],'O'),'O'),['O','O']);
  assert.equal(compoundsForPair('O','O')[0].formula,'O2');
  assert.match(compoundsForPair('Na','Cl')[0].kind,/Ionic.*formula unit/);
 });
 it('returns no invented properties for unsupported or invalid pairs',()=>{
  assert.deepEqual(compoundsForPair('He','Ne'),[]);
  assert.deepEqual(compoundsForPair('Unobtainium','H'),[]);
  assert.deepEqual(selectElement(['H'],'Unobtainium'),['H']);
  assert.deepEqual(selectElement(['H','O'],'C'),['C']);
 });
 it('keeps formulas, atom counts and primary references consistent',()=>{
  for(const compound of COMPOUNDS){
   assert.deepEqual(Object.fromEntries(formulaParts(compound.formula).map(p=>[p.symbol,p.count])),compound.atoms);
   assert.ok(compound.molarMass>0);assert.match(compound.source,/^https:\/\/webbook\.nist\.gov\//);
   assert.ok(['Liquid','Solid','Gas'].includes(compound.phase));
  }
  assert.equal(ELEMENTS.length,118);assert.equal(new Set(ELEMENTS.map(e=>e.symbol)).size,118);
  assert.equal(ELEMENTS.at(-1).number,118);assert.equal(ELEMENTS.at(-1).symbol,'Og');
 });
});

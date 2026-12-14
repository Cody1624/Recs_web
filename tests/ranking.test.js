import test from 'node:test';
import assert from 'node:assert/strict';
import {rankPlaces,mapPool} from '../src/mobile/ranking.js';

const place={id:1, name:'Cafe', coords:[14.55,121.02],score:8.5,reviews:60};
test('nearby scopes before slicing, with an explicit wider fallback',()=>{
 const pool=[place,{...place,id:2,coords:[14.65,121.05]}];
 const close=rankPlaces(pool,[14.55,121.02]);
 assert.equal(close.nearby,true);
 assert.equal(close.results.length,1);
 assert.equal(close.results[0].km,0);
 assert.equal(rankPlaces(pool,[14.8,121.04]).nearby,false);
});
test('protect first screen from sparse ratings and repeated brands',()=>{
 const pool=[place,{...place,name:'Other',id:2,score:10,reviews:3},{...place,id:3,score:8.4},{...place,id:4,reviews:1},{...place,id:5,name:' '}];
 assert.deepEqual(rankPlaces(pool,null).results.map(r=>r.id),[1,2,3]);
});
test('legacy metadata matches both ID and name',()=>{
 const [result]=mapPool([place],{1:{name:'Renamed',slug:'wrong'}});
 assert.equal(result.slug,undefined);
});

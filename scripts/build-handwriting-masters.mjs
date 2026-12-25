// Reproducibly convert the original editable JSON dataset to a typed, offline module.
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const file=new URL('../data/nepali-handwriting-masters.json',import.meta.url);
const output=new URL('../js/writing-hand-master.ts',import.meta.url);
const data=JSON.parse(await readFile(file,'utf8'));
assert.equal(data.schemaVersion,1);
assert.deepEqual(data.coordinateSystem,{width:300,height:300});
const expected='अ आ इ ई उ ऊ ऋ ए ऐ ओ औ अं अः क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण त थ द ध न प फ ब भ म य र ल व श ष स ह क्ष त्र ज्ञ'.split(' ');
assert.equal(expected.length,49);
assert.deepEqual(Object.keys(data.masters).sort(),expected.sort());
const validSource=/^https:\/\/learning\.cehrd\.gov\.np\/pluginfile\.php\/102643\/mod_resource\/content\/1\/1\.pdf#page=[1-9]\d*$/;
function validateStroke(s){
 assert.ok(['line','dot'].includes(s.kind));
 assert.ok(typeof s.label==='string' && s.label.trim().length>3);
 assert.ok(Number.isFinite(s.width)&&s.width>0&&s.width<=30);
 assert.ok(typeof s.d==='string'&&/^M\s*[-\d.]/.test(s.d)&&/^[MLCQZHVAmlcqzhva0-9 .,\-+]+$/.test(s.d));
 const numbers=s.d.match(/[-+]?\d*\.?\d+/g).map(Number);
 assert.ok(numbers.every(n=>Number.isFinite(n)&&n>=0&&n<=300),'coordinates outside normalized paper');
 if(s.kind==='dot')assert.ok(Number.isFinite(s.dot?.x)&&Number.isFinite(s.dot?.y)&&s.dot.x>=0&&s.dot.x<=300&&s.dot.y>=0&&s.dot.y<=300);
 else assert.ok(numbers.length>=4);
}
for(const [letter,m] of Object.entries(data.masters)){
 assert.ok(validSource.test(m.source),letter+' missing workbook page');
 assert.ok(typeof m.note==='string'&&m.note.trim().length>0);
 assert.ok(m.strokes.length>0&&m.strokes.length<=15);
 m.strokes.forEach(validateStroke);
 for(const a of m.alternatives??[]){assert.ok(Number.isInteger(a.stepIndex)&&a.stepIndex>=0&&a.stepIndex<m.strokes.length);validateStroke(a.stroke);}
}
const preamble=`// Generated from data/nepali-handwriting-masters.json. Edit that dataset; run scripts/build-handwriting-masters.mjs.
export interface HandStroke {
  d: string;
  label: string;
  width: number;
  kind: 'line' | 'dot';
  dot?: {x:number;y:number};
}
export interface HandMaster {
  strokes: HandStroke[];
  source: string;
  note: string;
  alternatives?: {stepIndex:number;stroke:HandStroke}[];
}
export const handMasters: Record<string, HandMaster> = `;
const content=preamble+JSON.stringify(data.masters,null,2)+';\n';
if(process.argv.includes('--check'))assert.equal(await readFile(output,'utf8'),content,'Run the handwriting dataset build');
else await writeFile(output,content);
console.log('Validated '+Object.keys(data.masters).length+' original handwriting models.');

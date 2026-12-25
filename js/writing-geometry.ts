/** Paper registration, shared by the animated and printed practice stages.
 * Writing is not graded. The headline follows the actual reviewed model instead
 * of misaligning the accent-bearing vowels to a fixed universal guideline. */
import type { HandMaster } from './writing-hand-master.js';
export interface PaperGeometry {readonly headline:number;readonly midline:number;readonly baseline:number}
export function paperGeometry(model?:HandMaster): PaperGeometry {
  const horizontal=model?.strokes.find(s=>/headline/i.test(s.label)&&/left to right/i.test(s.label));
  const coordinates=horizontal?.d.match(/[-+]?\d*\.?\d+/g)?.map(Number);
  const y=coordinates?.filter((_,i)=>i%2===1)??[];
  const anchor=y.length&&Math.max(...y)-Math.min(...y)<5?y.reduce((sum,v)=>sum+v,0)/y.length:73;
  const headline=Math.min(110,Math.max(55,anchor)),baseline=240;
  return {headline,midline:(headline+baseline)/2,baseline};
}

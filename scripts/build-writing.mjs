import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
const generated=spawnSync(process.execPath,['scripts/build-handwriting-masters.mjs'],{stdio:'inherit'});if(generated.error)throw generated.error;if(generated.status!==0)process.exit(generated.status??1);
const tsc=process.env.TSC||resolve('node_modules/.bin/tsc');
const common=['--strict','--skipLibCheck','--noEmitOnError','--lib','ES2022,DOM,DOM.Iterable'];
const run=(args)=>{const result=spawnSync(tsc,[...common,...args],{stdio:'inherit'});if(result.error)throw result.error;if(result.status!==0)process.exit(result.status??1)};
run(['--target','ES2020','--module','none','--moduleDetection','legacy','js/practice.ts','js/writing-prompts.ts','js/writing-prompt-cues.ts']);
run(['--target','ES2022','--module','ES2022','--moduleResolution','bundler','js/writing-studio.ts','js/writing-compose.ts','js/writing-roman-input.ts','js/writing-prompt-print.ts','js/writing-focus.ts','js/writing-navigation-polish.ts','js/writing-gallery-theme-picker.ts']);

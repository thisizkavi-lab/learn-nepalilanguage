// Local review only. Bundle classic and modular code into a single browser
// request because the desktop preview's cache can omit dependency requests.
// Production source and public site are unchanged.
import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const stage=resolve(process.env.NEPALI_PREVIEW_DIR||'/tmp/nepali-writing-local-preview');
const origin=process.env.NEPALI_PREVIEW_ORIGIN||'http://127.0.0.1:4181';
const esbuild=process.env.ESBUILD||resolve(root,'node_modules/.bin/esbuild');
const run=(command,args)=>{const result=spawnSync(command,args,{cwd:root,stdio:'inherit'});if(result.error)throw result.error;if(result.status)throw Error(command+' exited '+result.status)};
const temp=mkdtempSync(join(tmpdir(),'nepali-preview-bundle-'));
try {
  mkdirSync(stage,{recursive:true});
  run('rsync',['-a','--exclude=*.ts','--exclude=.DS_Store','assets','css','js','content','artico-port',stage+'/']);
  run('rsync',['-a','--include=*.html','--exclude=*',root,stage+'/']);
  const name='writing-preview-'+Date.now()+'.js';
  const entry=join(temp,'entry.js'),out=join(temp,'modules.js');
  const modules=['writing-studio','writing-compose','writing-prompt-print','writing-roman-input','writing-focus','writing-navigation-polish','writing-gallery-theme-picker'];
  writeFileSync(entry,modules.map(x=>'import '+JSON.stringify(join(root,'js',x+'.js'))+';').join('\n'));
  run(esbuild,[entry,'--bundle','--format=iife','--target=es2022','--define:import.meta.url='+JSON.stringify(origin+'/js/'+name),'--outfile='+out]);
  const classics=['practice','writing-prompts-data','writing-prompt-cues','writing-prompts'];
  const contents=classics.map(x=>readFileSync(join(root,'js',x+'.js'),'utf8')).concat(readFileSync(out,'utf8'));
  writeFileSync(join(stage,'js',name),contents.join('\n;\n'));
  const html=readFileSync(join(root,'practice.html'),'utf8').replace(/    <script(?: type="module")? src="js\/[^"]+"><\/script>\n/g,'').replace('<!-- Scripts -->','<!-- Local preview bundle -->\n    <script src="js/'+name+'"></script>');
  writeFileSync(join(stage,'practice.html'),html);
  process.stdout.write(origin+'/practice.html?review='+name+'#more?view=all\n');
} finally {rmSync(temp,{recursive:true,force:true})}

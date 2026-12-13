/* Learn Nepali graded story reader. Keep sidebar, hover glossary, TTS, roman toggle,
   translation reveal, completion and chapter tabs. */
(() => {
'use strict';
const LEVELS=window.READING_STORY_LEVELS||[];
const SOURCES=window.READING_SOURCES||[];
const REFERENCES=window.READING_REFERENCES||[];
let viewingLibrary=false;
const visitSettings=new Map();
let storageUnavailable=false;
function showStorageStatus(){
const status=document.getElementById('reading-storage-status');
if(status)status.hidden=!storageUnavailable;
}
function readSetting(key,fallback=null){
if(visitSettings.has(key))return visitSettings.get(key);
try{return localStorage.getItem(key)??fallback;}
catch{storageUnavailable=true;showStorageStatus();return fallback;}
}
function writeSetting(key,value){
visitSettings.set(key,value);
try{localStorage.setItem(key,value);}
catch{storageUnavailable=true;showStorageStatus();}
}
const COMMON={
'र':['and','ra'],'म':['I','ma'],'उसले':['he/she (agent)','usle'],'उनी':['he/she','unī'],
'एक':['one','ek'],'एउटा':['one / a','euṭā'],'दुई':['two','duī'],'घर':['home','ghar'],
'गाउँ':['village','gāũ'],'गाउँमा':['in a village','gāũmā'],'थियो':['was','thiyo'],
'थिए':['were','thie'],'छ':['is','cha'],'छन्':['are','chan'],'तर':['but','tara'],
'त्यसपछि':['after that','tyaspachi'],'पछि':['after','pachi'],'धेरै':['very / many','dherai'],
'दिन':['day','din'],'एकदिन':['one day','ekdin'],'सानो':['small','sāno'],'ठूलो':['large','ṭhūlo'],
'सधैँ':['always','sadhaĩ'],'अब':['now','aba'],'राम्रो':['good','rāmro'],
'पानी':['water','pānī'],'साथी':['friend','sāthī'],'फेरि':['again','pheri'],
'भन्यो':['said','bhanyo'],'भनिन्':['said','bhanin'],'भने':['said','bhane'],
'आयो':['came','āyo'],'गयो':['went','gayo'],'खुसी':['happy','khusī'],
'कसरी':['how','kasarī'],'किन':['why','kina'],'के':['what','ke'],'पनि':['also','pani'],
'भयो':['happened','bhayo'],'आफ्नो':['own','āphno'],'सबै':['all','sabai']
};
let levelIndex=0,storyIndex=0;
let showRoman=readSetting('nepali-show-roman')!=='false';
let completed;
try{
const saved=JSON.parse(readSetting('nepali-reading-completed-v1','[]'));
completed=new Set(Array.isArray(saved)?saved.filter(id=>typeof id==='string'):[]);
}catch{completed=new Set()}
const byId=id=>document.getElementById(id);
function el(tag,cls,txt){
const node=document.createElement(tag);
if(cls)node.className=cls;
if(txt!==undefined)node.textContent=txt;
return node;
}
function updateVocab(word,info){
const bar=byId('vocab-display');
bar.replaceChildren(el('span','vocab-np',word));
if(info){
if(showRoman&&info[1])bar.appendChild(el('span','vocab-roman',info[1]));
bar.appendChild(el('span','vocab-en',info[0]));
}else bar.appendChild(el('span','vocab-en','Not yet in the glossary'));
}
function strip(word){return word.replace(/^[“"‘'(\[]+|[।,?!:;”"’')\]]+$/g,'');}
function lookup(story,word){let clean=strip(word);return story.glossary[clean]||COMMON[clean]||null;}
function speaker(text){
const btn=el('button','speak-btn','▶');
btn.type='button';btn.title='Play with a Nepali browser voice, when available';
btn.setAttribute('aria-label','Listen to Nepali paragraph');
btn.addEventListener('click',()=>{
const voice=window.speechSynthesis&&speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith('ne'));
if(!voice){byId('vocab-display').replaceChildren(el('span','vocab-hint','A Nepali voice is not available in this browser.'));return;}
speechSynthesis.cancel();
const utt=new SpeechSynthesisUtterance(text);utt.lang='ne-NP';utt.rate=.85;utt.voice=voice;
speechSynthesis.speak(utt);
btn.classList.add('speak-active');setTimeout(()=>btn.classList.remove('speak-active'),600);
});return btn;
}
function sidebar(){
const ul=byId('level-list');ul.replaceChildren();
const libraryLink=byId('reading-library-link');
libraryLink.classList.toggle('active',viewingLibrary);
if(viewingLibrary)libraryLink.setAttribute('aria-current','page');else libraryLink.removeAttribute('aria-current');
LEVELS.forEach((level,i)=>{
const li=el('li');
const button=el('button','level-item'+(!viewingLibrary&&i===levelIndex?' active':''));
button.type='button';button.dataset.level=level.id;
if(!viewingLibrary&&i===levelIndex)button.setAttribute('aria-current','true');
const info=el('div','level-info');
info.append(el('span','level-label',level.english),el('span','level-sublabel',level.stories.length+' guided stories'));
button.append(el('span','level-icon',level.number),info);
const fn=()=>setReading(i,0);
button.addEventListener('click',fn);
li.appendChild(button);ul.appendChild(li);
});
}
function progress(){
const stories=LEVELS[levelIndex].stories;
const count=stories.filter(s=>completed.has(s.id)).length;
byId('progress-bar-container').hidden=false;
byId('progress-label').textContent=count+' / '+stories.length+' stories completed';
byId('progress-fill').style.width=(count/stories.length*100)+'%';
}
function parsedRoute(){
const route=decodeURIComponent(location.hash.slice(1)).split('/');
let li=LEVELS.findIndex(l=>l.id===route[0]);
if(li===-1){
const saved=readSetting('nepali-reading-last','').split('/');
li=LEVELS.findIndex(l=>l.id===saved[0]);
if(li===-1)return[0,0];
route[1]=saved[1];
}
const si=LEVELS[li].stories.findIndex(s=>s.id===route[1]);
return[li,Math.max(0,si)];
}
function setReading(li,si,modifyUrl=true){
viewingLibrary=false;
byId('vocab-bar').hidden=false;
byId('reading-content').classList.remove('is-library');
levelIndex=li;storyIndex=si;
const level=LEVELS[li];const story=level.stories[si];
writeSetting('nepali-reading-last',level.id+'/'+story.id);
if(modifyUrl&&location.hash!=='#'+level.id+'/'+story.id)history.pushState(null,'','#'+level.id+'/'+story.id);
sidebar();render();closeMenu();
if(window.speechSynthesis)speechSynthesis.cancel();
if(modifyUrl){byId('reading-view-title').focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});}
}
function addHoverable(parent,story,raw){
const info=lookup(story,raw);const w=el('span','hoverable-word',raw);
w.tabIndex=0;w.setAttribute('role','button');
const show=()=>{updateVocab(strip(raw),info);w.classList.add('word-active');};
w.addEventListener('mouseenter',show);
w.addEventListener('focus',show);
w.addEventListener('click',show);
w.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();show();}});
w.addEventListener('mouseleave',()=>w.classList.remove('word-active'));
w.addEventListener('blur',()=>w.classList.remove('word-active'));
parent.append(w,document.createTextNode(' '));
}
function render(){
const lvl=LEVELS[levelIndex],story=lvl.stories[storyIndex];
const main=byId('reading-content');main.replaceChildren();
byId('vocab-display').replaceChildren(el('span','vocab-hint','Hover or tap any Nepali word to see its meaning'));
const header=el('header','content-header');
const back=el('a','reading-back','← Reading library');back.href='#library';
const heading=el('h2','',lvl.english);heading.id='reading-view-title';heading.tabIndex=-1;
header.append(back,heading,el('p','content-subtitle',lvl.description));
document.title=story.title+' · Learn Nepali';
main.appendChild(header);
const tabs=el('nav','item-tabs');tabs.setAttribute('aria-label','Choose a story');
lvl.stories.forEach((s,i)=>{
const btn=el('button','item-tab'+(storyIndex===i?' active':''),(i+1)+'. '+s.title);
btn.type='button';if(storyIndex===i)btn.setAttribute('aria-current','page');
btn.addEventListener('click',()=>setReading(levelIndex,i));tabs.appendChild(btn);
});
main.appendChild(tabs);
const block=el('article','reading-block story-reading');
block.append(el('h3','reading-title',story.title));
const metadata=el('div','story-meta');
metadata.append(el('span','story-tag',story.category),el('span','story-origin',story.origin));
block.appendChild(metadata);
if(story.illustration){
const figure=el('figure','story-illustration'),img=el('img');
img.src='assets/reading/'+story.illustration+'.png';
img.alt='Illustration for '+story.title;img.loading='lazy';img.decoding='async';
figure.appendChild(img);
const art=el('details','story-art');art.append(el('summary','','View illustration'),figure);block.appendChild(art);
}
const text=el('div','reading-text');
story.paragraphs.forEach(para=>{
const p=el('p','');para.trim().split(/\s+/).forEach(word=>addHoverable(p,story,word));
p.appendChild(speaker(para));text.appendChild(p);
});block.appendChild(text);
const toggle=el('button','translation-toggle','Show English Translation');
toggle.type='button';toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','story-translation');
const translation=el('div','translation-text hidden',story.translation.join('\n\n'));
translation.id='story-translation';
toggle.addEventListener('click',()=>{
const hidden=translation.classList.toggle('hidden');
toggle.textContent=hidden?'Show English Translation':'Hide English Translation';
toggle.setAttribute('aria-expanded',String(!hidden));
});block.append(toggle,translation);
block.appendChild(el('h4','story-subhead','Useful words'));
const glossary=el('div','story-glossary');
Object.entries(story.glossary).forEach(([np,info])=>{
const item=el('div','story-gloss-item');
item.appendChild(el('strong','',np));
const roman=el('span','roman-sub',info[1]);
if(!showRoman)roman.style.display='none';
item.append(roman,el('span','story-gloss-en',info[0]));
glossary.appendChild(item);
});block.appendChild(glossary);
block.appendChild(el('h4','story-subhead','Check your understanding'));
const questions=el('div','story-questions');
story.questions.forEach((item,i)=>{
const detail=el('details','story-question');
detail.append(el('summary','',(i+1)+'. '+item.q),el('p','story-answer',item.a));
questions.appendChild(detail);
});block.appendChild(questions);
if(story.source){
const credit=el('p','story-source','Story tradition / context: ');
const a=el('a','','Source');a.href=story.source;a.target='_blank';a.rel='noopener noreferrer';
credit.appendChild(a);block.appendChild(credit);
}
const actions=el('div','story-actions');
const mark=el('button','story-complete'+(completed.has(story.id)?' done':''),completed.has(story.id)?'✓ Completed':'✓ Mark as read');
mark.type='button';
mark.addEventListener('click',()=>{
if(completed.has(story.id))completed.delete(story.id);else completed.add(story.id);
writeSetting('nepali-reading-completed-v1',JSON.stringify([...completed]));
mark.classList.toggle('done',completed.has(story.id));
mark.textContent=completed.has(story.id)?'✓ Completed':'✓ Mark as read';progress();
});actions.appendChild(mark);
if(storyIndex>0){const prev=el('button','story-nav','← Previous');prev.type='button';prev.addEventListener('click',()=>setReading(levelIndex,storyIndex-1));actions.appendChild(prev);}
if(storyIndex<lvl.stories.length-1){const next=el('button','story-nav','Next story →');next.type='button';next.addEventListener('click',()=>setReading(levelIndex,storyIndex+1));actions.appendChild(next);}
block.appendChild(actions);main.appendChild(block);progress();
}

function closeMenu(){
byId('reading-sidebar').classList.remove('open');
byId('reading-menu-toggle').setAttribute('aria-expanded','false');
}
function readingLink(level,story,className){
const link=el('a',className,story.title);link.href='#'+level.id+'/'+story.id;return link;
}
function sourceEntry(source){
const item=el('li','library-source'),header=el('div','source-heading'),titles=el('div');
titles.appendChild(el('h4','',source.title));
if(source.subtitle)titles.appendChild(el('span','source-subtitle',source.subtitle));
titles.appendChild(el('p','source-publisher',source.publisher));
const link=el('a','source-open','Open source ↗');
link.href=source.url;link.target='_blank';link.rel='noopener noreferrer';
link.setAttribute('aria-label','Open '+source.title+' at its source (new tab)');
header.append(titles,link);
item.append(header,el('span','source-kind',source.kind),el('p','source-description',source.description));
const details=el('details','source-details');
details.append(el('summary','','Credits & use'),el('p','',source.authors),el('p','',source.rights));
if(source.licenseUrl){
const license=el('a','','License information ↗');license.href=source.licenseUrl;
license.target='_blank';license.rel='noopener noreferrer';details.appendChild(license);
}
item.appendChild(details);return item;
}
function librarySection(title,intro,id){
const section=el('section','library-section');section.id=id;
section.append(el('h3','',title),el('p','library-section-intro',intro));return section;
}
function renderLibrary(){
viewingLibrary=true;document.title='Reading Library · Learn Nepali';
byId('vocab-bar').hidden=true;byId('progress-bar-container').hidden=true;
const main=byId('reading-content');main.classList.add('is-library');main.replaceChildren();
const header=el('header','library-header'),heading=el('h2','','Read Nepali');
heading.id='reading-view-title';heading.tabIndex=-1;
header.append(el('p','content-kicker','Reading library'),heading,
el('p','library-intro','Start with a guided story, or explore books made for Nepali readers.'));
const jumps=el('nav','library-jumps');jumps.setAttribute('aria-label','On this page');
[['Guided stories','guided-stories'],['Books & stories','source-books'],['Study reference','study-reference']].forEach(([label,id])=>{
const button=el('button','',label);button.type='button';
button.addEventListener('click',()=>{const target=byId(id);target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({behavior:'smooth',block:'start'});});
jumps.appendChild(button);
});header.appendChild(jumps);main.appendChild(header);
const saved=readSetting('nepali-reading-last','').split('/');
const savedLevel=LEVELS.find(level=>level.id===saved[0]);
const savedStory=savedLevel&&savedLevel.stories.find(story=>story.id===saved[1]);
if(savedStory){
const resume=readingLink(savedLevel,savedStory,'library-resume');
resume.replaceChildren(el('span','resume-label','Continue reading'),el('strong','',savedStory.title),el('span','resume-arrow','→'));
main.appendChild(resume);
}
const total=LEVELS.reduce((sum,level)=>sum+level.stories.length,0);
const guided=librarySection('Guided stories',total+' stories with word meanings, English translations, and questions. Choose a collection by theme.','guided-stories');
const collections=el('div','library-collections');
LEVELS.forEach((level,i)=>{
const details=el('details','library-collection');details.open=savedLevel?level.id===savedLevel.id:i===0;
const summary=el('summary'),label=el('span','collection-label');
label.append(el('strong','',level.english),el('span','',level.label));
const count=level.stories.filter(story=>completed.has(story.id)).length;
summary.append(label,el('span','collection-count',count+' / '+level.stories.length+' read'));details.appendChild(summary);
const list=el('ol','library-story-list');
level.stories.forEach(story=>{
const item=el('li'),link=readingLink(level,story,'library-story-link');
link.appendChild(el('span','library-story-state',completed.has(story.id)?'Read ✓':'→'));
item.appendChild(link);list.appendChild(item);
});details.appendChild(list);collections.appendChild(details);
});guided.appendChild(collections);main.appendChild(guided);
const books=librarySection('Books & stories','A small shelf of published Nepali reading. Each link opens the original source in a new tab.','source-books');
const bookList=el('ul','library-source-list');SOURCES.forEach(source=>bookList.appendChild(sourceEntry(source)));
books.appendChild(bookList);main.appendChild(books);
const reference=librarySection('Study reference','For the language questions that come up as you read.','study-reference');
const referenceList=el('ul','library-source-list');REFERENCES.forEach(source=>referenceList.appendChild(sourceEntry(source)));
reference.appendChild(referenceList);main.appendChild(reference);
sidebar();closeMenu();
}
function loadRoute(focus=false){
if(location.hash==='#reading-main'&&byId('reading-content').childNodes.length)return;
if(!location.hash||location.hash==='#library')renderLibrary();
else {let route;try{route=parsedRoute();}catch{route=[0,0];}setReading(route[0],route[1],false);}
if(window.speechSynthesis)speechSynthesis.cancel();
if(focus){byId('reading-view-title').focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});}
}

document.addEventListener('DOMContentLoaded',()=>{
if(!LEVELS.length)return;
showStorageStatus();
const toggle=byId('roman-toggle');
if(toggle){toggle.checked=showRoman;toggle.addEventListener('change',()=>{
showRoman=toggle.checked;
writeSetting('nepali-show-roman',String(showRoman));
document.querySelectorAll('.roman-sub,.vocab-roman').forEach(el=>el.style.display=showRoman?'':'none');
});}
const theme=byId('theme-toggle');
if(theme)theme.addEventListener('click',()=>{
const next=document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark';
document.documentElement.setAttribute('data-theme',next);
writeSetting('nepali-theme',next);
});
const menu=byId('reading-menu-toggle');
if(menu)menu.addEventListener('click',()=>{
const nav=byId('reading-sidebar');nav.classList.toggle('open');
menu.setAttribute('aria-expanded',String(nav.classList.contains('open')));
});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&byId('reading-sidebar').classList.contains('open')){closeMenu();menu.focus();}});
window.addEventListener('hashchange',()=>loadRoute(true));
loadRoute();
});
})();

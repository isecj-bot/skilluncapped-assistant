const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const read = file => fs.readFileSync(require('node:path').join(__dirname, '..', file), 'utf8');
const manifest = JSON.parse(read('manifest.json'));
const lessons = ['rlbz0sc2jh','125h75bhs1','st8swx7y2p','pkblcqcn8r'].map(id =>
  'https://www.skill-capped.com/lol/browse/all/' + id + '/c8lpr1mtz9?collection=jungle-essentials&role=jungle');
const first = lessons[0].replace('collection=jungle-essentials&','');

// The visible course list uses direct <a data-course-lesson> rows, not nested links.
async function fixture(start=first, urls=lessons, cache=null, media=null) {
  const fields = {}, destinations = [], events = {}, saved = [];
  const field = id => fields[id] ??= {};
  let host, click;
  const shadow = {append(){},getElementById:field,querySelector:s=>field(s.split('"')[1])};
  const location = new URL(start);
  location.assign = url=>destinations.push(url);
  const rows = urls.map((href,i)=>({
    href, matches:s=>s==='a[href]' && !!href,
    hasAttribute:k=>k==='aria-current' && new URL(location.href).pathname===new URL(href||first).pathname,
    getAttribute:()=>null,
    querySelector:s=>s==='[data-course-lesson-title]'?{textContent:'Lesson '+(i+1)}:null
  }));
  const list = {querySelectorAll:()=>rows,closest:()=>null,getAttribute:()=>'Three Pillars of Jungling lessons'};
  const document = {
    documentElement:{append:node=>{host=node;}},
    createElement:()=>({style:{},attachShadow:()=>shadow,addEventListener:(type,fn)=>{if(type==='click')click=fn;}}),
    getElementById:()=>null,
    querySelector:s=>s==='#learning-course-videos'?list:s==='video'?media:!media && s.includes('Membership required to watch')?{}:null
  };
  const ctx = vm.createContext({
    window:{location,addEventListener:(name,fn)=>events[name]=fn},document,location,URL,console,AbortController,
    MutationObserver:class{observe(){}},setInterval(){},setTimeout:fn=>fn(),
    chrome:{storage:{local:{get:async key=>({[key]:cache}),set:async data=>saved.push(data)}}}
  });
  for(const name of ['src/scanners/CoursePageAdapter.js','src/OfficialPlayerCompanion.js'])
    vm.runInContext(read(name),ctx);
  const settle = ()=>new Promise(resolve=>setImmediate(resolve));
  await settle();
  return {field,destinations,saved,visible:()=>!!host&&!host.hidden,
    go:async url=>{location.href=url;events.popstate?.();await settle();},
    press:action=>click({target:{closest:()=>({dataset:{action}})}})};
}

test('direct anchor rows advance and go back with collection and role intact', async()=>{
  const page=await fixture();
  assert.equal(page.field('prev').disabled,true);
  await page.press('next');
  assert.deepEqual(page.destinations,[lessons[1]]);
  await page.go(lessons[1]);
  assert.equal(page.field('lesson').textContent,'02. Lesson 2');
  await page.press('prev');
  assert.equal(page.destinations[1],lessons[0]);
  await page.go(lessons[3]);
  assert.equal(page.field('next').disabled,true);
});
test('membership gate disables playback and explains why', async()=>{
  const page=await fixture();
  assert.equal(page.field('play').disabled,true);
  assert.match(page.field('message').textContent,/membresía/i);
});
test('missing links and foreign course cache cannot enable next',async()=>{
  const page=await fixture(first,[first,null],{savedAt:Date.now(),
    playlist:[{url:first},{url:lessons[1].replace('c8lpr1mtz9','other')}]});
  assert.equal(page.field('next').disabled,true);
  await page.press('next');
  assert.deepEqual(page.destinations,[]);
});
test('handles entering and leaving a lesson without a full reload',async()=>{
  const catalog='https://www.skill-capped.com/lol/browse/course';
  const page=await fixture(catalog);
  assert.equal(page.visible(),false);
  await page.go(first);
  assert.equal(page.visible(),true);
  await page.go(catalog);
  assert.equal(page.visible(),false);
});

test('an accessible video supports resume, play, pause, speed, seek and cleanup',async()=>{
  const media=Object.assign(new EventTarget(),{
    paused:true,readyState:1,duration:133,currentTime:0,playbackRate:1,
    async play(){this.paused=false;this.dispatchEvent(new Event('play'));},
    pause(){this.paused=true;this.dispatchEvent(new Event('pause'));}
  });
  const page=await fixture(first,lessons,{seconds:31,saved:Date.now()},media);
  assert.equal(media.currentTime,31);
  await page.press('play');
  assert.equal(page.field('message').textContent,'Reproduciendo');
  await page.press('forward');
  assert.equal(media.currentTime,41);
  await page.press('speed');
  assert.equal(media.playbackRate,1.25);
  await page.press('play');
  assert.equal(media.paused,true);
  assert.equal(page.saved.at(-1)['skilluncapped-position-rlbz0sc2jh'].seconds,41);
  await page.go('https://www.skill-capped.com/lol/browse/course');
  const count=page.saved.length;
  media.pause();
  assert.equal(page.saved.length,count);
});


function netlify(url, options={}) {
  const entry=manifest.content_scripts.find(s=>s.matches.includes('https://skilluncapped.netlify.app/*'));
  assert.equal(entry.run_at,'document_idle');
  const location=new URL('https://skilluncapped.netlify.app/');
  location.searchParams.set('url',url);
  const input=Object.assign(new EventTarget(),{value:options.value||''});
  const video=Object.assign(new EventTarget(),{paused:true,readyState:0});
  const stream=new EventTarget();
  let clicks=0, timeout, panel;
  stream.click=()=>{clicks++;stream.dispatchEvent(new Event('click'));};
  const document=Object.assign(new EventTarget(),{
    body:{append:e=>panel=e},
    createElement:()=>({style:{},children:[],setAttribute(){},append(e){this.children.push(e);}}),
    getElementById:id=>({url:input,video,'su-playback-status':panel})[id],
    querySelector:s=>s==='button[onclick="stream()"]' && !options.missing?stream:null,
    querySelectorAll:()=>[]
  });
  const ctx=vm.createContext({document,location,window:{location},URL,URLSearchParams,Event,console,
    setTimeout:fn=>{timeout=fn;return 1;},clearTimeout:()=>{timeout=null;},
    chrome:{storage:{local:{get:async key=>({[key]:{savedAt:Date.now(),playlist:lessons.map(url=>({url}))}})}}}});
  for(const path of entry.js)vm.runInContext(read(path),ctx);
  return {input,video,clicks,panel,document,expire:()=>timeout?.(),status:()=>panel.children[0].textContent};
}
test('Netlify fills the third lesson, clicks Stream once and stays on Netlify for adjacent lessons',async()=>{
  const f=netlify(lessons[2]);
  assert.equal(f.input.value,lessons[2]);
  assert.equal(f.clicks,1);
  await new Promise(resolve=>setImmediate(resolve));
  const links=f.panel.children.filter(e=>e.href).map(e=>new URL(e.href));
  assert.deepEqual(links.map(u=>u.searchParams.get('url')),[lessons[1],lessons[3]]);
  assert.ok(links.every(u=>u.origin==='https://skilluncapped.netlify.app'));
  f.expire();
  assert.match(f.status(),/no asignó una fuente/);
  f.video.dispatchEvent(new Event('playing'));
  assert.equal(f.status(),'Reproduciendo');
});
test('media errors and loading without frames are distinct from no source',()=>{
  const f=netlify(first);
  f.video.currentSrc='blob:test';
  f.video.duration=340;
  f.video.buffered={length:0};
  f.video.dispatchEvent(new Event('waiting'));
  f.expire();
  assert.match(f.status(),/5:40.*Sin datos.*aún no hay imagen/);
  f.video.error={code:2};f.video.dispatchEvent(new Event('error'));
  assert.match(f.status(),/error de red/);
});
test('foreign origins, credentials, non-lessons and occupied inputs do not trigger Stream',()=>{
  for(const bad of ['javascript:alert(1)','https://skill-capped.com.example.org/',first.replace('www.','me@www.'),'https://www.skill-capped.com/account'])
    assert.equal(netlify(bad).clicks,0);
  assert.equal(netlify(first,{value:'another URL'}).clicks,0);
  assert.match(netlify(first,{missing:true}).status(),/Faltan controles/);
});

test('displays HLS codes without reflecting untrusted error text',()=>{
  const f=netlify(first);
  const emit=detail=>f.document.dispatchEvent(new CustomEvent('su-hls-status',{detail}));
  const diagnostic=f.panel.children[1];
  emit('normalized');
  assert.match(diagnostic.textContent,/corregida/);
  emit('HTTP 403');
  assert.match(diagnostic.textContent,/403/);
  emit('private');
  assert.doesNotMatch(diagnostic.textContent,/private/);
  f.video.dispatchEvent(new Event('playing'));
  assert.equal(diagnostic.textContent,'');
});

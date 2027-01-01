// Run with: node --test tests/navigation.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../src/scanners/NavigationHandler.js'), 'utf8');

function fixture() {
  const opened = [], saved = [];
  const window = {
    location: {
      origin:'https://www.skill-capped.com',
      href:'https://www.skill-capped.com/lol/browse/all/rlbz0sc2jh/c8lpr1mtz9'
    },
    open(url) { opened.push(url); return {closed:false, close(){}, location:{replace(url){opened.push(url);}}}; }
  };
  const context = {
    window, URL, console, setTimeout, clearTimeout, Date,
    chrome:{storage:{local:{set(data){saved.push(data);return Promise.resolve();}}}}
  };
  vm.createContext(context);
  vm.runInContext(source + '\nthis.NavigationHandler = NavigationHandler;', context);
  return {handler:new context.NavigationHandler(), opened, saved};
}
test('opens official lesson without Netlify', () => {
  const f=fixture();
  f.handler.openTool('https://www.skill-capped.com/lol/browse/all/rlbz0sc2jh/c8lpr1mtz9?role=jungle');
  assert.equal(f.opened.length,1);
  assert.match(f.opened[0],/^https:\/\/www\.skill-capped\.com\//);
});
test('rejects unexpected and script destinations', () => {
  const f=fixture();
  f.handler.openTool('javascript:alert(1)');
  f.handler.openTool('https://skill-capped.com.attacker.example/video');
  assert.equal(f.opened.length,0);
});
test('caches valid playlist only', () => {
  const f=fixture();
  const lesson='https://www.skill-capped.com/lol/browse/all/rlbz0sc2jh/c8lpr1mtz9';
  f.handler.openTool(lesson,[{url:lesson,number:'01',title:'Jungle'}],0,'Three Pillars');
  assert.equal(f.saved[0]['skilluncapped-course-c8lpr1mtz9'].playlist.length,1);
  f.handler.openTool(lesson,[{url:'https://evil.example/x'}]);
  assert.equal(f.saved.length,1);
});
test('removes the legacy commentary suffix', () => {
  const f=fixture();
  f.handler.openTool('https://www.skill-capped.com/lol/commentaries/abc123/qqq');
  assert.equal(f.opened[0],'https://www.skill-capped.com/lol/commentaries/abc123');
});

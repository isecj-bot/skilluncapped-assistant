const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const prefix='data:application/x-mpegURL;base64,';
const encode=s=>prefix+btoa(s);
const decode=s=>atob(s.slice(prefix.length));
const header='#EXTM3U\n#EXT-X-PLAYLIST-TYPE:VOD\n#EXT-X-TARGETDURATION:10';
const entries='#EXTINF:10,\nfirst.ts\n#EXTINF:10,\nsecond.ts\n';
function fixture() {
    const manifest=JSON.parse(read('manifest.json'));
    const entry=manifest.content_scripts.find(e=>e.world==='MAIN');
    assert.deepEqual(entry.matches,['https://skilluncapped.netlify.app/*']);
    const events=[], listeners={};
    const player={loadSource(s){assert.equal(this,player);return s;},on(type,fn){listeners[type]=fn;}};
    const document={addEventListener(type,fn){listeners[type]=fn;},dispatchEvent(e){events.push(e.detail);}};
    const window={hls:player,Hls:{Events:{ERROR:'hlsError'}}};
    vm.runInNewContext(read(entry.js[0]),{window,document,CustomEvent,atob,btoa});
    listeners.click();
    return {events,player,listeners};
}
test('repairs joined VOD tags exactly once and retains media entries',()=>{
    const {player,events}=fixture();
    const output=player.loadSource(encode(header+entries));
    assert.equal(decode(output),header+'\n'+entries+'#EXT-X-ENDLIST\n');
    assert.equal(player.loadSource(output),output);
    assert.deepEqual(events,['normalized']);
});
test('leaves other manifests, non-data sources and incomplete lists untouched',()=>{
    const {player,events}=fixture();
    for (const s of ['https://example.org/example.m3u8',prefix+'!!',encode(header+'\n'+entries),
        encode(header.replace('VOD','EVENT')+entries),encode(header+entries+'#EXTINF:10,\n')]) {
        assert.equal(player.loadSource(s),s);
    }
    assert.equal(events.length,0);
});
test('only diagnostic codes cross the page boundary',()=>{
    const {listeners,events}=fixture();
    listeners.hlsError(null,{response:{code:403,url:'private'}});
    listeners.hlsError(null,{fatal:true,type:'mediaError'});
    listeners.hlsError(null,{fatal:true,type:'private'});
    assert.deepEqual(events,['HTTP 403','mediaError','otherError']);
});

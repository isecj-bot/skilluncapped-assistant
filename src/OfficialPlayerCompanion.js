// Controls the official Skill-Capped HTML video player only; does not bypass access controls.
(() => {
  if (!/^\/[^/]+\/browse\/(?:all|course)\//.test(location.pathname) && !/\/commentaries\//.test(location.pathname)) return;
  if (document.getElementById('skilluncapped-companion')) return;
  let playlist = [], courseName = '', video = null, currentVideoId = '', boundId = '';
  let lastLocation = location.href, pending = false, restoring = 0, lastSave = 0;
  const speeds = [1, 1.25, 1.5, 1.75, 2];
  const route = (href = location.href) => {
    try {
      const u = new URL(href, location.origin);
      if (u.origin !== location.origin) return null;
      const m = u.pathname.match(/^\/[^/]+\/browse\/(?:all|course)\/([^/]+)\/([^/]+)\/?$/);
      return m ? { id:m[1], course:m[2], href:u.href } : null;
    } catch { return null; }
  };
  const host=document.createElement('div');
  host.id='skilluncapped-companion';
  host.style.cssText='position:fixed;bottom:16px;right:16px;z-index:2147483645';
  const shadow=host.attachShadow({mode:'open'});
  const style=document.createElement('style');
  style.textContent=[
    ':host{all:initial}*{box-sizing:border-box}',
    '.panel{width:min(330px,calc(100vw - 32px));padding:12px;border-radius:13px;',
    'border:1px solid #5f799a;background:#142034f2;color:#eef4ff;',
    'font:13px/1.4 system-ui,sans-serif;box-shadow:0 12px 30px #0007}',
    '.head{display:flex;align-items:center;justify-content:space-between;gap:8px}',
    '.meta{font-size:11px;color:#b9cbe4;margin-top:5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.row{display:flex;gap:6px;margin-top:9px}',
    'button{flex:1;background:#273a54;border:1px solid #597493;color:#fff;',
    'border-radius:8px;padding:7px;cursor:pointer;font:inherit}',
    'button:hover:not(:disabled){background:#3e5d7e}',
    'button:focus-visible{outline:2px solid #aad3ff;outline-offset:2px}',
    'button:disabled{opacity:.45;cursor:not-allowed}',
    '.message{font-size:11px;color:#b6cce8;margin-top:9px}',
    '.collapsed .body{display:none}.small{flex:0;min-width:32px}'
  ].join('');
  shadow.append(style);
  const panel=document.createElement('section');
  panel.className='panel';
  panel.innerHTML=[
    '<div class="head"><strong>SkillUncapped · Companion</strong>',
    '<button class="small" data-action="collapse" aria-label="Ocultar o mostrar">−</button></div>',
    '<div class="body"><div id="course" class="meta"></div><div id="lesson" class="meta"></div>',
    '<div class="row"><button data-action="prev">← Anterior</button><button data-action="next">Siguiente →</button></div>',
    '<div class="row"><button data-action="back">−10 s</button><button data-action="play">▶ / ❚❚</button>',
    '<button data-action="forward">+10 s</button></div>',
    '<div class="row"><button data-action="speed">1×</button><button data-action="pip">Imagen en imagen</button></div>',
    '<div class="message" id="message" role="status" aria-live="polite"></div></div>'
  ].join('');
  shadow.append(panel);
  document.documentElement.append(host);
  const el=id=>shadow.getElementById(id);
  const button=id=>shadow.querySelector('[data-action="'+id+'"]');
  const message=value=>{el('message').textContent=value;};
  const index=()=>playlist.findIndex(p=>route(p.url)?.id===route()?.id);

  function extract(r) {
    const list=document.querySelector('#learning-course-videos');
    if(!r||!list)return null;
    const rows=[...list.querySelectorAll('[data-course-lesson]')];
    if(!rows.length)return null;
    const items=rows.map((row,i)=>{
      const link=row.querySelector('a[href*="/browse/course/"], a[href*="/browse/all/"]');
      let url=link?.href;
      if(!route(url)){
        const img=row.querySelector('img[data-rail-poster],img[src*="/posters/"],img[src*="/videos/"]');
        const src=img?.getAttribute('src')||img?.getAttribute('srcset')||'';
        const id=src.match(/\/posters\/(?:[^/?]+\/)*([a-z0-9]{10})\.(?:jpg|png|webp)(?:[?\s]|$)/i)?.[1]||
          src.match(/\/videos\/([a-z0-9]{10})\//i)?.[1];
        if(id){const u=new URL(r.href);u.pathname=u.pathname.replace(/\/[^/]+\/[^/]+\/?$/, '/'+id+'/'+r.course);url=u.href;}
      }
      return {url,number:row.querySelector('[data-number-tag]')?.textContent.trim()||String(i+1),
        title:row.querySelector('[data-course-lesson-title]')?.textContent.trim()||
          row.getAttribute('aria-label')?.split(',')[0]||'Episodio '+(i+1)};
    });
    if(items.some(p=>!route(p.url)))return null;
    return {items,name:list.closest('[data-course-navigation]')?.querySelector('h2')?.textContent.trim()||
      list.getAttribute('aria-label')?.replace(/\s+lessons$/i,'')||''};
  }
  function save() {
    if(!video||!boundId||!Number.isFinite(video.duration)||!Number.isFinite(video.currentTime)||video.duration<=0)return;
    const seconds=video.currentTime>=video.duration-15?0:video.currentTime;
    chrome.storage.local.set({['skilluncapped-position-'+boundId]:{seconds,saved:Date.now()}})
      .catch(error=>console.warn('SkillUncapped: failed to save playback position',error));
  }
  function restore() {
    if(!video||!boundId)return;
    const token=++restoring, target=video, id=boundId;
    chrome.storage.local.get('skilluncapped-position-'+id).then(data=>{
      if(token!==restoring||video!==target||boundId!==id)return;
      const state=data['skilluncapped-position-'+id];
      if(state&&Date.now()-state.saved<7*86400000&&state.seconds>10&&
          Number.isFinite(video.duration)&&state.seconds<video.duration-20){
        video.currentTime=state.seconds;
        message('Reanudado desde '+Math.floor(state.seconds)+' segundos');
      }
    }).catch(console.warn);
  }
  function connectVideo(){
    const candidate=document.querySelector('video');
    if(candidate===video){
      if(video&&boundId!==currentVideoId){save();boundId=currentVideoId;restoring++;if(video.readyState>=1)restore();}
      return;
    }
    save();video=candidate;boundId=currentVideoId;restoring++;
    if(!video)return;
    video.addEventListener('loadedmetadata',restore);
    video.addEventListener('timeupdate',()=>{if(Date.now()-lastSave>10000){lastSave=Date.now();save();}});
    video.addEventListener('pause',save);
    video.addEventListener('ended',save);
    video.addEventListener('error',()=>message('Error del video oficial: '+(video.error?.code||'desconocido')));
    if(video.readyState>=1)restore();
  }
  function render(){
    const i=index(), r=route();
    el('course').textContent=courseName||'Reproductor oficial';
    el('lesson').textContent=i>=0?playlist[i].number+'. '+playlist[i].title:
      (r?'Lección '+r.id:'Comentario');
    button('prev').disabled=i<=0;
    button('next').disabled=i<0||i>=playlist.length-1;
    ['play','back','forward','speed'].forEach(id=>button(id).disabled=!video);
    button('pip').disabled=!video||!document.pictureInPictureEnabled||!video.requestPictureInPicture;
    if(video){button('speed').textContent=video.playbackRate+'×';if(!video.error)message(video.paused?'Pausado':'Reproduciendo');}
    else message('El video no está accesible desde esta página (posible iframe).');
  }
  async function refresh(){
    const r=route();
    if(currentVideoId!==(r?.id||'')){save();currentVideoId=r?.id||'';restoring++;}
    const scanned=extract(r);
    if(scanned){playlist=scanned.items;courseName=scanned.name;}
    else if(r){
      try{
        const key='skilluncapped-course-'+r.course;
        const saved=(await chrome.storage.local.get(key))[key];
        if(saved&&Array.isArray(saved.playlist)&&Date.now()-saved.savedAt<7*86400000&&
            saved.playlist.every(p=>Boolean(route(p.url)))){
          playlist=saved.playlist;courseName=saved.courseName||'';
        }else{playlist=[];courseName='';}
      }catch(error){console.warn('SkillUncapped: playlist not available',error);}
    }else{playlist=[];courseName='';}
    connectVideo();render();
  }
  function schedule(){
    if(pending)return;pending=true;
    setTimeout(()=>{pending=false;lastLocation=location.href;refresh().catch(console.warn);},150);
  }
  panel.addEventListener('click',async event=>{
    const action=event.target.closest('button')?.dataset.action;
    if(!action)return;
    if(action==='collapse'){
      panel.classList.toggle('collapsed');
      button('collapse').textContent=panel.classList.contains('collapsed')?'+':'−';
      return;
    }
    if(action==='prev'||action==='next'){
      const item=playlist[index()+(action==='next'?1:-1)];
      if(item&&route(item.url)){save();location.assign(item.url);}
      return;
    }
    if(!video)return;
    try{
      if(action==='play'){if(video.paused)await video.play();else video.pause();}
      if(action==='back')video.currentTime=Math.max(0,video.currentTime-10);
      if(action==='forward')video.currentTime=Math.min(video.duration||Infinity,video.currentTime+10);
      if(action==='speed')video.playbackRate=speeds[(speeds.indexOf(video.playbackRate)+1)%speeds.length];
      if(action==='pip'){if(document.pictureInPictureElement)await document.exitPictureInPicture();
        else await video.requestPictureInPicture();}
    }catch(error){message('Control no disponible: '+error.message);return;}
    render();
  });
  new MutationObserver(changes=>{
    if(changes.some(change=>!host.contains(change.target)))schedule();
  }).observe(document.documentElement,{childList:true,subtree:true});
  window.addEventListener('popstate',schedule);
  window.addEventListener('pagehide',save);
  setInterval(()=>{if(location.href!==lastLocation||!video||!video.isConnected)schedule();},1000);
  refresh().catch(console.warn);
})();
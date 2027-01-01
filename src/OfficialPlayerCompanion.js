// Controls the official Skill-Capped HTML video player only; does not bypass access controls.
(() => {
  if (document.getElementById('skilluncapped-companion')) return;
  let playlist = [], courseName = '', video = null, currentVideoId = '', boundId = '';
  let lastLocation = location.href, pending = false, restoring = 0, lastSave = 0;
  const speeds = [1, 1.25, 1.5, 1.75, 2];
  const adapter = new CoursePageAdapter();
  const route = href => {
    if (typeof href !== 'string' || !href.trim()) return null;
    const parsed = adapter.getCourseRoute(href);
    return parsed && {id:parsed.videoId, course:parsed.courseId, href:parsed.url.href};
  };
  let refreshId = 0, listeners = null;
  const gated = () => Boolean(document.querySelector('[aria-label="Membership required to watch"]'));
  const host=document.createElement('div');
  host.id='skilluncapped-companion';
  host.style.cssText='position:fixed;bottom:16px;right:16px;z-index:2147483645';
  const shadow=host.attachShadow({mode:'open'});
  const style=document.createElement('style');
  style.textContent=[
    ':host{all:initial}:host([hidden]){display:none}*{box-sizing:border-box}',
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
  host.hidden=true;
  document.documentElement.append(host);
  const el=id=>shadow.getElementById(id);
  const button=id=>shadow.querySelector('[data-action="'+id+'"]');
  const message=value=>{el('message').textContent=value;};
  function index(){
    const current=route(location.href);
    if(!current)return -1;
    return playlist.findIndex(item=>{
      const lesson=route(item.url);
      return lesson?.course===current.course && lesson.id===current.id;
    });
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
  function connectVideo(candidate){
    if(candidate===video && boundId===currentVideoId)return;
    save();
    listeners?.abort();
    listeners=null;
    video=candidate;
    boundId=currentVideoId;
    restoring++;
    lastSave=0;
    if(!video)return;
    listeners=new AbortController();
    const options={signal:listeners.signal};
    video.addEventListener('loadedmetadata',restore,options);
    video.addEventListener('timeupdate',()=>{if(Date.now()-lastSave>10000){lastSave=Date.now();save();}},options);
    video.addEventListener('pause',save,options);
    video.addEventListener('ended',save,options);
    for(const type of ['play','pause','ratechange','error'])video.addEventListener(type,render,options);
    if(video.readyState>=1)restore();
  }
  function render(){
    const i=index(), r=route(location.href);
    el('course').textContent=courseName||'Reproductor oficial';
    el('lesson').textContent=i>=0?playlist[i].number+'. '+playlist[i].title:
      (r?'Lección '+r.id:'Comentario');
    button('prev').disabled=i<=0;
    button('next').disabled=i<0||i>=playlist.length-1;
    ['play','back','forward','speed'].forEach(id=>button(id).disabled=!video);
    button('pip').disabled=!video||!document.pictureInPictureEnabled||!video.requestPictureInPicture;
    if(video){
      button('speed').textContent=video.playbackRate+'×';
      message(video.error?'Error del video oficial ('+video.error.code+')':video.paused?'Pausado':'Reproduciendo');
    }else if(gated()){
      message('Skill Capped requiere membresía para esta clase. Comprueba tu sesión y el acceso de tu cuenta.');
    }else message('Esperando el video oficial. Los controles necesitan un video accesible en esta página.');
  }
  async function refresh(){
    const token=++refreshId, href=location.href, r=route(href);
    host.hidden=!r && !/\/commentaries\/[^/]+/.test(location.pathname);
    currentVideoId=r?.id||'';
    playlist=[];
    courseName='';
    if(host.hidden){connectVideo(null);return;}
    connectVideo(gated()?null:document.querySelector('video'));
    const scanned=r && adapter.getContext(href);
    if(scanned){
      playlist=scanned.playlist;
      courseName=scanned.courseName;
    }else if(r){
      render();
      try{
        const key='skilluncapped-course-'+r.course;
        const saved=(await chrome.storage.local.get(key))[key];
        if(token!==refreshId || href!==location.href)return;
        if(saved && Array.isArray(saved.playlist) && Date.now()-saved.savedAt<7*86400000 &&
            saved.playlist.every(p=>route(p?.url)?.course===r.course)){
          playlist=saved.playlist;
          courseName=saved.courseName||'';
        }
      }catch(error){console.warn('SkillUncapped: playlist not available',error);}
    }
    render();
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
      const i=index();
      if(i<0)return;
      const target=route(playlist[i+(action==='next'?1:-1)]?.url);
      if(target && target.course===route(location.href)?.course){save();location.assign(target.href);}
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
    if(host.hidden && location.href===lastLocation)return;
    if(changes.some(change=>!host.contains(change.target)))schedule();
  }).observe(document.documentElement,{childList:true,subtree:true});
  window.addEventListener('popstate',schedule);
  window.addEventListener('pagehide',save);
  setInterval(()=>{if(location.href!==lastLocation || (video && !video.isConnected))schedule();},1000);
  refresh().catch(console.warn);
})();

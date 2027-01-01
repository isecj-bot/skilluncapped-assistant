// Safely redirect unsupported old Netlify player links to authorized lesson URLs.
(() => {
  const raw=new URLSearchParams(location.search).get('url');
  if(!raw)return;
  try{
    const target=new URL(raw);
    if(target.protocol!=='https:'||
        (target.hostname!=='skill-capped.com'&&!target.hostname.endsWith('.skill-capped.com')))return;
    if(/\/commentaries\/[^/]+\/qqq\/?$/.test(target.pathname)){
      target.pathname=target.pathname.replace(/\/qqq\/?$/,'');
    }
    location.replace(target.href);
  }catch(error){console.warn('SkillUncapped: invalid legacy URL',error);}
})();
// Handle the original Netlify ?url= contract in place. Never redirect back to Skill Capped.
(() => {
    if (location.origin !== 'https://skilluncapped.netlify.app' || location.pathname !== '/') return;
    const nav = new NavigationHandler();
    const lesson = nav.lessonUrl(new URLSearchParams(location.search).get('url'));
    if (!lesson || document.getElementById('su-playback-status')) return;

    const panel = document.createElement('aside');
    panel.id = 'su-playback-status';
    panel.style.cssText = 'position:fixed;bottom:12px;right:12px;z-index:2147483646;max-width:min(360px,90vw);background:#142034;color:#fff;padding:12px;border-radius:10px;font:14px/1.45 system-ui';
    const status = document.createElement('div');
    status.setAttribute('role','status');
    panel.append(status);
    document.body.append(panel);
    const show = message => { status.textContent = message; };
    const input = document.getElementById('url');
    const stream = document.querySelector('button[onclick="stream()"]') ||
        Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Stream');
    const video = document.getElementById('video');
    if (!input || !stream || !video) {
        show('Faltan controles de SkillUncapped. Comprueba el formulario de la página.');
        return;
    }
    let timer;
    const diagnostic = document.createElement('div');
    panel.append(diagnostic);
    const labels = {
        normalized:'Lista HLS corregida. Esperando datos.',
        networkError:'Error de red al cargar el video.',
        mediaError:'Error al procesar el video.',
        muxError:'Error al combinar audio y video.',
        otherError:'El reproductor HLS informó un error fatal.'
    };
    // The page can send events too. Only accept predefined labels and HTTP codes.
    document.addEventListener('su-hls-status', event => {
        const detail = event.detail;
        if (typeof detail !== 'string') return;
        if (Object.hasOwn(labels,detail)) diagnostic.textContent = labels[detail];
        else if (/^HTTP [45]\d{2}$/.test(detail)) diagnostic.textContent = 'El reproductor recibió ' + detail + '.';
    });
    video.addEventListener('playing', () => { diagnostic.textContent = ''; });
    function finish(message) {
        clearTimeout(timer);
        show(message);
    }
    function checkProgress() {
        if (video.readyState >= 2) {
            finish(video.paused ? 'Video listo. Pulsa reproducir.' : 'Reproduciendo');
            return;
        }
        if (video.currentSrc || video.src || video.srcObject) {
            const duration = Math.floor(video.duration);
            const label = Number.isFinite(duration) && duration > 0
                ? 'Duración ' + Math.floor(duration / 60) + ':' + String(duration % 60).padStart(2,'0') + '. '
                : 'Hay una fuente de video. ';
            show(label + (video.buffered?.length ? 'Hay datos, pero aún no hay imagen.' :
                'Sin datos en el búfer, aún no hay imagen.'));
        } else if (document.getElementById('status')?.textContent?.trim()) {
            show('SkillUncapped sigue buscando el video. Espera a que termine.');
        } else {
            show('SkillUncapped aún no asignó una fuente de video. Revisa el aviso de la página.');
        }
        timer = setTimeout(checkProgress, 5000);
    }
    stream.addEventListener('click', () => {
        diagnostic.textContent = '';
        finish('Enlace enviado a SkillUncapped. Esperando el video…');
        timer = setTimeout(checkProgress, 15000);
    }, true);
    video.addEventListener('waiting', () => {
        finish('Esperando datos del video…');
        timer = setTimeout(checkProgress, 5000);
    });
    video.addEventListener('canplay', () => finish(video.paused ? 'Video listo. Pulsa reproducir.' : 'Reproduciendo'));
    video.addEventListener('playing', () => finish('Reproduciendo'));
    video.addEventListener('pause', () => finish('En pausa'));
    video.addEventListener('ended', () => finish('Video terminado'));
    video.addEventListener('error', () => {
        const cause = ['','carga cancelada','error de red','error de decodificación','fuente no compatible'][video.error?.code];
        finish('Error del reproductor · ' + (cause || 'sin código'));
    });
    async function courseControls() {
        const course = lesson.pathname.match(/\/browse\/(?:course|all)\/[\w-]+\/([\w-]+)\/?$/)?.[1];
        if (!course) return;
        const key = 'skilluncapped-course-' + course;
        const data = (await chrome.storage.local.get(key))[key];
        if (!Array.isArray(data?.playlist) || !(Date.now() - data.savedAt < 7*86400000)) return;
        const items = data.playlist.map(item => nav.lessonUrl(item?.url));
        if (items.some(u => !u || !u.pathname.includes('/browse/') ||
            u.pathname.split('/').filter(Boolean).at(-1) !== course)) return;
        const i = items.findIndex(u => u.pathname === lesson.pathname);
        if (i < 0) return;
        const title = document.createElement('div');
        title.textContent = (i+1) + '/' + items.length + ' · ' + data.playlist[i].title;
        panel.append(title);
        for (const [next, label] of [[i-1,'← Anterior'], [i+1,'Siguiente →']]) {
            if (!items[next]) continue;
            const link = document.createElement('a');
            const destination = new URL(location.origin);
            destination.searchParams.set('url', items[next].href);
            link.href = destination.href;
            link.textContent = label;
            link.style.cssText = 'color:#b6daff;margin-right:12px';
            panel.append(link);
        }
    }
    courseControls().catch(() => console.warn('SkillUncapped: course list unavailable'));
    if (video.readyState >= 1 || video.srcObject) {
        show('Ya hay una fuente de video en el reproductor.');
        return;
    }
    if (input.value && input.value !== lesson.href) {
        show('Ya hay otro enlace en el formulario. Compruébalo antes de pulsar Stream.');
        return;
    }
    input.value = lesson.href;
    input.dispatchEvent(new Event('input', {bubbles:true}));
    input.dispatchEvent(new Event('change', {bubbles:true}));
    show('Enlace preparado. Pulsa Stream si la carga no empieza.');
    if (!stream.disabled) stream.click();
})();

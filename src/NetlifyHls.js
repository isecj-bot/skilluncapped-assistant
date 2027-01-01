// Runs on the Netlify page only. Correct the player's own inline VOD playlist.
// Do not change media URLs, request headers, encryption, credentials or access checks.
(() => {
    const prefix = 'data:application/x-mpegURL;base64,';
    function normalize(source) {
        if (typeof source !== 'string' || !source.startsWith(prefix) || source.length > 2000000) return source;
        try {
            const original = atob(source.slice(prefix.length));
            if (!original.startsWith('#EXTM3U\n#EXT-X-PLAYLIST-TYPE:VOD\n') ||
                !/^#EXT-X-TARGETDURATION:10#EXTINF:10,\r?$/m.test(original)) return source;
            let fixed = original.replace(/^#EXT-X-TARGETDURATION:10#EXTINF:10,\r?$/m,
                '#EXT-X-TARGETDURATION:10\n#EXTINF:10,');
            const lines = fixed.split(/\r?\n/);
            const entries = lines.filter(line => line && !line.startsWith('#'));
            if (!entries.length || entries.length !== lines.filter(line => line.startsWith('#EXTINF:')).length)
                return source;
            if (!lines.includes('#EXT-X-ENDLIST')) fixed += (fixed.endsWith('\n') ? '' : '\n') + '#EXT-X-ENDLIST\n';
            return prefix + btoa(fixed);
        } catch { return source; }
    }

    const notify = detail => document.dispatchEvent(new CustomEvent('su-hls-status', {detail}));
    const connected = new WeakSet();
    function connect() {
        const player = window.hls;
        if (!player || typeof player.loadSource !== 'function' || connected.has(player)) return;
        const load = player.loadSource;
        player.loadSource = function(source, ...args) {
            const fixed = normalize(source);
            if (source !== fixed) notify('normalized');
            return load.call(this, fixed, ...args);
        };
        connected.add(player);
        if (typeof player.on !== 'function' || !window.Hls?.Events?.ERROR) return;
        player.on(window.Hls.Events.ERROR, (_, error) => {
            const code = Number(error?.response?.code);
            if (Number.isInteger(code) && code >= 400 && code <= 599) notify('HTTP ' + code);
            else if (error?.fatal) {
                const type = ['networkError','mediaError','muxError'].includes(error.type) ? error.type : 'otherError';
                notify(type);
            }
        });
    }
    document.addEventListener('click', connect, true);
    connect();
})();

class NavigationHandler {
    constructor() {
        this.playButtonPending = false;
        this.checkInterval = null;
        this.pendingUrlTransformer = null;
        this.pendingMetadata = null;
        this.pendingContextResolver = null;
        this.pendingWindow = null;
        this.pendingTimeout = null;
        this.pendingStartUrl = null;
        this.pendingFallback = null;
    }

    clearPendingNavigation(closeWindow = false) {
        clearTimeout(this.pendingTimeout);
        if (closeWindow && this.pendingWindow && !this.pendingWindow.closed) this.pendingWindow.close();
        this.playButtonPending = false;
        this.pendingUrlTransformer = null;
        this.pendingMetadata = null;
        this.pendingContextResolver = null;
        this.pendingWindow = null;
        this.pendingStartUrl = null;
        this.pendingFallback = null;
    }

    notifyPendingNavigation(urlTransformer = null, metadata = null, contextResolver = null, fallback = null) {
        this.clearPendingNavigation(true);
        this.playButtonPending = true;
        this.pendingUrlTransformer = urlTransformer;
        this.pendingMetadata = metadata;
        this.pendingContextResolver = contextResolver;
        this.pendingStartUrl = window.location.href;
        this.pendingFallback = fallback;
        this.pendingWindow = window.open('about:blank', '_blank');
        if (this.pendingWindow) this.pendingWindow.opener = null;

        this.pendingTimeout = setTimeout(() => {
            if (!this.pendingFallback?.url) {
                this.clearPendingNavigation(true);
                return;
            }
            const playbackWindow = this.pendingWindow;
            const pendingFallback = this.pendingFallback;
            const pendingMetadata = this.pendingMetadata;
            this.clearPendingNavigation();
            if (playbackWindow?.closed) return;
            this.openTool(pendingFallback.url, [], -1, pendingFallback.courseName, pendingMetadata, playbackWindow);
        }, 10000);
    }

    handleUrlChange(newUrl) {
        if (this.playButtonPending && newUrl !== this.pendingStartUrl) {
            const urlTransformer = this.pendingUrlTransformer;
            const metadata = this.pendingMetadata;
            const targetUrl = urlTransformer ? urlTransformer(newUrl) : newUrl;
            const context = this.pendingContextResolver?.(targetUrl);
            if (this.pendingContextResolver && !context) return;
            if (targetUrl) {
                const playbackWindow = this.pendingWindow;
                const courseName = context?.courseName || this.pendingFallback?.courseName || null;
                this.clearPendingNavigation();
                if (playbackWindow?.closed) return;
                this.openTool(targetUrl, context?.playlist || [], context?.index ?? -1,
                    courseName, metadata, playbackWindow);
            }
        }
    }

    // Only share public lesson paths and course filters with the external player.
    lessonUrl(raw) {
        if (typeof raw !== 'string' || !raw.trim()) return null;
        try {
            const u = new URL(raw, window.location.origin);
            if (!['https://www.skill-capped.com', 'https://skill-capped.com'].includes(u.origin)
                || u.username || u.password) return null;
            if (!/^\/[\w-]+\/(?:browse\/(?:course|all)\/[\w-]+\/[\w-]+|commentaries\/[\w-]+(?:\/qqq)?)\/?$/.test(u.pathname)) return null;
            const clean = new URL(u.origin + u.pathname.replace(/\/commentaries\/([\w-]+)\/qqq\/?$/, '/commentaries/$1'));
            for (const key of ['collection', 'role']) {
                const value = u.searchParams.get(key);
                if (value && /^[\w-]{1,100}$/.test(value)) clean.searchParams.set(key, value);
            }
            return clean;
        } catch { return null; }
    }

    openTool(url, playlist = [], index = -1, courseName = null, commentary = null, playbackWindow = null) {
        const lesson = this.lessonUrl(url);
        if (!lesson) {
            if (playbackWindow && !playbackWindow.closed) playbackWindow.close();
            console.warn('SkillUncapped: invalid lesson link');
            return;
        }
        const target = new URL('https://skilluncapped.netlify.app/');
        target.searchParams.set('url', lesson.href);
        const course = lesson.pathname.match(/\/browse\/(?:course|all)\/[\w-]+\/([\w-]+)\/?$/)?.[1];
        if (course && Array.isArray(playlist) && playlist.length) {
            const items = playlist.slice(0, 300).flatMap(item => {
                const linked = this.lessonUrl(item?.url);
                if (!linked || !linked.pathname.includes('/browse/') ||
                    linked.pathname.split('/').filter(Boolean).at(-1) !== course) return [];
                return [{url:linked.href, number:String(item.number ?? '').slice(0, 8),
                    title:String(item.title ?? '').slice(0, 200)}];
            });
            if (items.some(item => new URL(item.url).pathname === lesson.pathname)) {
                // Leave titles and other lessons in extension storage, out of the Netlify URL.
                chrome.storage.local.set({['skilluncapped-course-' + course]:{
                    playlist:items, courseName:typeof courseName === 'string' ? courseName.slice(0,160) : '',
                    savedAt:Date.now()
                }}).catch(() => console.warn('SkillUncapped: unable to cache playlist'));
            }
        }
        if (playbackWindow && !playbackWindow.closed) playbackWindow.location.replace(target.href);
        else window.open(target.href, '_blank', 'noopener,noreferrer');
    }
}

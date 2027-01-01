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

    openTool(url, playlist = [], index = -1, courseName = null, commentary = null, playbackWindow = null) {
  let target;
  try { target = new URL(url, window.location.origin); }
  catch {
    console.error('SkillUncapped: Invalid lesson URL', url);
    if (playbackWindow && !playbackWindow.closed) playbackWindow.close();
    return;
  }
  const hostname = target.hostname.toLowerCase();
  if (target.protocol !== 'https:' || (hostname !== 'skill-capped.com' && !hostname.endsWith('.skill-capped.com'))) {
    console.warn('SkillUncapped: Refusing unexpected video destination', target.origin);
    if (playbackWindow && !playbackWindow.closed) playbackWindow.close();
    return;
  }
  if (/\/commentaries\/[^/]+\/qqq\/?$/.test(target.pathname)) {
    target.pathname = target.pathname.replace(/\/qqq\/?$/, '');
  }
  const match = target.pathname.match(/^\/[^/]+\/browse\/(?:all|course)\/[^/]+\/([^/]+)\/?$/);
  if (match && Array.isArray(playlist) && playlist.length) {
    const key = `skilluncapped-course-${match[1]}`;
    const cleanPlaylist = playlist.slice(0, 300).map(item => ({
      url: typeof item.url === 'string' ? item.url : '',
      number: String(item.number ?? ''),
      title: String(item.title ?? '')
    })).filter(item => {
      try {
        const value = new URL(item.url);
        return value.protocol === 'https:' && (value.hostname === 'skill-capped.com' || value.hostname.endsWith('.skill-capped.com'));
      } catch { return false; }
    });
    if (cleanPlaylist.length) {
      chrome.storage.local.set({ [key]: {
        playlist: cleanPlaylist,
        courseName: typeof courseName === 'string' ? courseName.slice(0, 160) : null,
        savedAt: Date.now()
      } }).catch(error => console.warn('SkillUncapped: Could not save playlist', error));
    }
  }
  // The old off-site player depends on a retired video CDN.
  // Use the account-authorized page instead of trying to bypass access controls.
  if (playbackWindow && !playbackWindow.closed) playbackWindow.location.replace(target.href);
  else window.open(target.href, '_blank', 'noopener');
}
}

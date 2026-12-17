((session) => {
  window.astrovaishDetachPdfDownload?.();
  let port;
  window.astrovaishDetachPdfDownload = () => {
    window.removeEventListener('message', connect);
    document.removeEventListener('click', download, true);
    port?.close();
    if (window.astrovaishVoicePort === port) delete window.astrovaishVoicePort;
  };
  const maxBytes = 16 * 1024 * 1024;
  let downloading = false;

  window.addEventListener('message', connect);
  function connect(event) {
    if (event.data !== session || event.ports?.length !== 1) return;
    window.removeEventListener('message', connect);
    port = event.ports[0];
    if (location.pathname === '/chat' && /AstrovaishAndroid\/[2345]\b/.test(navigator.userAgent)) {
      window.astrovaishVoicePort = port;
      window.dispatchEvent(new Event('astrovaish-voice-port-ready'));
    }
    document.addEventListener('click', download, true);
  }

  async function download(click) {
    const link = click.target.closest?.('a[href]');
    if (!link) return;
    const url = new URL(link.href);
    const catalogPdf = url.origin === location.origin &&
      /^\/api\/birth-reports\/[a-f0-9-]{36}\/download$/i.test(url.pathname);
    const blobPdf = link.href.startsWith('blob:' + location.origin + '/') && /\.pdf$/i.test(link.download);
    if (!catalogPdf && !blobPdf) return;
    click.preventDefault();
    if (downloading) return;

    downloading = true;
    try {
      const response = await fetch(link.href, {redirect:'error'});
      if (!response.ok) throw new Error('download');
      const blob = await response.blob();
      if (!/^application\/pdf(?:;|$)/i.test(blob.type)) throw new Error('content type');
      const filename = response.headers.get('Content-Disposition')?.match(/filename="([a-z0-9-]+\.pdf)"/i)?.[1]
        || link.download || 'astrovaish-report.pdf';
      if (!blob.size || blob.size > maxBytes) throw new Error('size');
      port.postMessage(JSON.stringify({ type:'start', filename, size:blob.size }));
      for (let offset = 0; offset < blob.size; offset += 24 * 1024) {
        const slice = new Uint8Array(await blob.slice(offset, offset + 24 * 1024).arrayBuffer());
        const data = btoa(String.fromCharCode(...slice));
        port.postMessage(JSON.stringify({ type:'chunk', data }));
      }
      port.postMessage('{"type":"finish"}');
    } catch {
      port.postMessage('{"type":"error"}');
    } finally {
      downloading = false;
    }
  }
})

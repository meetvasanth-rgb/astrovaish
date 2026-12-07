((session) => {
  window.astrovaishDetachPdfDownload?.();
  let port;
  window.astrovaishDetachPdfDownload = () => {
    window.removeEventListener('message', connect);
    document.removeEventListener('click', download, true);
    port?.close();
  };
  const maxBytes = 16 * 1024 * 1024;
  let downloading = false;

  window.addEventListener('message', connect);
  function connect(event) {
    if (event.data !== session || event.ports?.length !== 1) return;
    window.removeEventListener('message', connect);
    port = event.ports[0];
    document.addEventListener('click', download, true);
  }

  async function download(click) {
    const link = click.target.closest?.('a[download]');
    if (!link || !link.href.startsWith('blob:' + location.origin + '/') ||
        !/\.pdf$/i.test(link.download)) return;
    click.preventDefault();
    if (downloading) return;

    downloading = true;
    try {
      const blob = await (await fetch(link.href)).blob();
      if (!blob.size || blob.size > maxBytes) throw new Error('size');
      port.postMessage(JSON.stringify({ type:'start', filename:link.download, size:blob.size }));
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

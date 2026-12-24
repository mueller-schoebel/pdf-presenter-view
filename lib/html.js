// The HTML of the two webviews.
const vscode = require('vscode');
const crypto = require('node:crypto');

const BODY = {
  audience: '<div id="current" class="slide"></div>',
  presenter: `<div id="progress"></div>
<main>
  <div id="current" class="slide"></div>
  <div id="notes"></div>
</main>
<aside>
  <div class="status"><span id="timer">00:00</span><span id="counter"></span></div>
  <h2>Next</h2>
  <div class="next-box"><div id="next" class="slide"></div><p id="end" hidden>End of presentation</p></div>
  <nav>
    <button data-type="prev">Back</button>
    <button data-type="next" class="primary">Next</button>
    <button data-type="black" aria-pressed="false">Black screen (B)</button>
    <button data-type="laser" aria-pressed="false">Laser pointer (L)</button>
    <button data-type="resetTimer">Reset timer</button>
    <button data-type="reopenAudience">Open audience window</button>
  </nav>
</aside>`,
};

function html(webview, extensionUri, role, pdfUri) {
  const asset = (...parts) => webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, 'media', ...parts));
  const nonce = crypto.randomBytes(16).toString('base64');
  const src = webview.cspSource;
  const attr = (value) => String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${src} 'nonce-${nonce}'; style-src ${src}; connect-src ${src}; font-src ${src} data:; img-src ${src} data:">
<link rel="stylesheet" href="${asset('style.css')}">
</head>
<body class="${role}" data-pdf="${attr(webview.asWebviewUri(pdfUri))}">
${BODY[role]}
<script type="module" nonce="${nonce}" src="${asset(`${role}.mjs`)}"></script>
</body>
</html>`;
}

module.exports = { html };

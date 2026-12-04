import React, { Component, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import qrcode from 'qrcode-generator';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  Link2,
  Mail,
  RotateCcw,
  ScanLine,
  Type,
  UserRound,
  Wifi,
} from 'lucide-react';
import './style.css';

const modes = [
  { id: 'link', label: 'Lien', icon: Link2 },
  { id: 'text', label: 'Texte', icon: Type },
  { id: 'wifi', label: 'Wi-Fi', icon: Wifi },
  { id: 'mail', label: 'E-mail', icon: Mail },
  { id: 'contact', label: 'Contact', icon: UserRound },
];

const defaults = {
  link: { url: 'https://exemple.fr' },
  text: { message: '' },
  wifi: { ssid: '', security: 'WPA', password: '', hidden: false },
  mail: { email: '', subject: '', body: '' },
  contact: { name: '', phone: '', email: '' },
};

const defaultInk = '#101729';
const defaultPaper = '#ffffff';

const escapeWifi = (value) => value.replace(/[\\;,:\"]/g, '\\$&');
const escapeCard = (value) => value.replace(/\\/g, '\\\\').replace(/[;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

function valueFor(mode, data) {
  if (mode === 'link') {
    if (!data.url.trim()) return '';
    const candidate = /^[a-z][a-z\d+.-]*:\/\//i.test(data.url) ? data.url : `https://${data.url}`;
    const url = new URL(candidate);
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname) throw new Error('Lien invalide');
    return url.href;
  }
  if (mode === 'text') return data.message.trim();
  if (mode === 'wifi') {
    if (!data.ssid.trim()) return '';
    const password = data.security === 'nopass' ? '' : `P:${escapeWifi(data.password)};`;
    return `WIFI:T:${data.security};S:${escapeWifi(data.ssid)};${password}H:${data.hidden};;`;
  }
  if (mode === 'mail') {
    if (!data.email.trim()) return '';
    const query = new URLSearchParams();
    if (data.subject) query.set('subject', data.subject);
    if (data.body) query.set('body', data.body);
    const suffix = query.size ? `?${query.toString().replace(/\+/g, '%20')}` : '';
    return `mailto:${encodeURIComponent(data.email).replace(/%40/g, '@')}${suffix}`;
  }
  if (!data.name.trim()) return '';
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${escapeCard(data.name)};;;;`, `FN:${escapeCard(data.name)}`];
  if (data.phone) lines.push(`TEL:${escapeCard(data.phone)}`);
  if (data.email) lines.push(`EMAIL:${escapeCard(data.email)}`);
  return [...lines, 'END:VCARD'].join('\r\n');
}

function makeCode(value) {
  if (!value) return null;
  const code = qrcode(0, 'M');
  const bytes = Array.from(new TextEncoder().encode(value), (byte) => String.fromCharCode(byte)).join('');
  code.addData(bytes, 'Byte');
  code.make();
  return Array.from({ length: code.getModuleCount() }, (_, row) =>
    Array.from({ length: code.getModuleCount() }, (_, column) => code.isDark(row, column)),
  );
}

function QrMark({ matrix, ink, paper }) {
  if (!matrix) return <div className="empty-qr">Votre code apparaîtra ici</div>;
  const size = matrix.length + 8;
  const path = matrix.flatMap((row, y) => row.map((dark, x) => dark ? `M${x + 4} ${y + 4}h1v1h-1z` : '')).join('');
  return <svg className="qr-art" viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" aria-label="Aperçu du QR code"><rect width={size} height={size} fill={paper} /><path fill={ink} d={path} /></svg>;
}

class AppBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return <main className="boot-fallback"><strong>QR Atelier</strong><span>Le générateur rencontre un problème de chargement</span><button type="button" onClick={() => window.location.reload()}>Réessayer</button></main>;
    }
    return this.props.children;
  }
}

function App() {
  const [mode, setMode] = useState('link');
  const [content, setContent] = useState(defaults);
  const [ink, setInk] = useState(defaultInk);
  const [paper, setPaper] = useState(defaultPaper);
  const [size, setSize] = useState(1024);
  const [notice, setNotice] = useState('');
  const data = content[mode];
  const result = useMemo(() => {
    try {
      return { value: valueFor(mode, data), error: '' };
    } catch (error) {
      return { value: '', error: error.message };
    }
  }, [data, mode]);
  const matrix = useMemo(() => {
    try { return makeCode(result.value); } catch { return null; }
  }, [result.value]);
  const ready = Boolean(matrix && !result.error);
  const update = (key, value) => setContent((current) => ({ ...current, [mode]: { ...current[mode], [key]: value } }));
  const reset = () => { setInk(defaultInk); setPaper(defaultPaper); setSize(1024); setNotice('Réglages réinitialisés'); };
  const svg = () => {
    if (!matrix) return '';
    const side = matrix.length + 8;
    const path = matrix.flatMap((row, y) => row.map((dark, x) => dark ? `M${x + 4} ${y + 4}h1v1h-1z` : '')).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" shape-rendering="crispEdges"><rect width="${side}" height="${side}" fill="${paper}"/><path fill="${ink}" d="${path}"/></svg>`;
  };
  const save = (blob, extension) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `qr-atelier-${mode}.${extension}`;
    link.click();
    URL.revokeObjectURL(url);
  };
  const downloadSvg = () => save(new Blob([svg()], { type: 'image/svg+xml' }), 'svg');
  const createPng = () => new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d');
    const scale = Math.floor(size / (matrix.length + 8));
    const offset = Math.floor((size - matrix.length * scale) / 2);
    context.fillStyle = paper;
    context.fillRect(0, 0, size, size);
    context.fillStyle = ink;
    matrix.forEach((row, y) => row.forEach((dark, x) => { if (dark) context.fillRect(offset + x * scale, offset + y * scale, scale, scale); }));
    canvas.toBlob(resolve, 'image/png');
  });
  const downloadPng = async () => save(await createPng(), 'png');
  const copyPng = async () => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': await createPng() })]);
      setNotice('QR code copié');
    } catch {
      setNotice('Utilisez le téléchargement PNG');
    }
  };

  return <div className="app-shell">
    <header className="topbar"><a className="brand" href="./"><span className="brand-mark"><ScanLine size={18} /></span><span>QR Atelier</span></a><div className="topbar-meta"><span>Générateur</span><span className="local-dot">Données locales</span></div></header>
    <main className="workbench">
      <section className="controls" aria-label="Paramètres du QR code">
        <div className="controls-intro"><h1>Créer un QR code</h1></div>
        <div className="field-set"><div className="section-title"><span>Contenu</span></div><div className="mode-list">{modes.map(({ id, label, icon: Icon }) => <button className={`mode ${mode === id ? 'is-active' : ''}`} key={id} type="button" aria-pressed={mode === id} onClick={() => { setMode(id); setNotice(''); }}><Icon size={17} /><span>{label}</span><span className="mode-key">{id === mode ? <Check size={15} /> : null}</span></button>)}</div><div className="form-area">{mode === 'link' && <label>Adresse web<input value={data.url} onChange={(event) => update('url', event.target.value)} placeholder="https://exemple.com" inputMode="url" /></label>}{mode === 'text' && <label>Texte à encoder<textarea value={data.message} onChange={(event) => update('message', event.target.value)} placeholder="Message" /></label>}{mode === 'wifi' && <><label>Nom du réseau<input value={data.ssid} onChange={(event) => update('ssid', event.target.value)} placeholder="Maison" /></label><div className="field-row"><label>Sécurité<select value={data.security} onChange={(event) => update('security', event.target.value)}><option value="WPA">WPA / WPA2</option><option value="WEP">WEP</option><option value="nopass">Ouvert</option></select></label>{data.security !== 'nopass' && <label>Mot de passe<input type="password" value={data.password} onChange={(event) => update('password', event.target.value)} /></label>}</div><label className="check-row"><input type="checkbox" checked={data.hidden} onChange={(event) => update('hidden', event.target.checked)} />Réseau masqué</label></>}{mode === 'mail' && <><label>Adresse e-mail<input type="email" value={data.email} onChange={(event) => update('email', event.target.value)} placeholder="john@exemple.com" /></label><label>Objet<input value={data.subject} onChange={(event) => update('subject', event.target.value)} /></label><label>Message<textarea value={data.body} onChange={(event) => update('body', event.target.value)} /></label></>}{mode === 'contact' && <><label>Nom complet<input value={data.name} onChange={(event) => update('name', event.target.value)} placeholder="John Doe" /></label><div className="field-row"><label>Téléphone<input value={data.phone} onChange={(event) => update('phone', event.target.value)} placeholder="+00 123 45 67 89" /></label><label>E-mail<input type="email" value={data.email} onChange={(event) => update('email', event.target.value)} placeholder="john@exemple.com" /></label></div></>}</div></div>
        <div className="field-set appearance"><div className="section-title"><span>Aspect</span><button className="reset" type="button" onClick={reset}><RotateCcw size={15} />Réinitialiser</button></div><div className="colour-grid"><label>Encre<span className="colour-input"><input type="color" value={ink} onChange={(event) => setInk(event.target.value)} /><code>{ink}</code></span></label><label>Fond<span className="colour-input"><input type="color" value={paper} onChange={(event) => setPaper(event.target.value)} /><code>{paper}</code></span></label><label>PNG<select value={size} onChange={(event) => setSize(Number(event.target.value))}><option value="512">512 px</option><option value="1024">1024 px</option><option value="2048">2048 px</option></select></label></div></div>
      </section>
      <section className="preview" aria-label="Aperçu du QR code"><div className="preview-bar"><span>Aperçu en direct</span><span className="resolution">{matrix ? `${matrix.length} × ${matrix.length}` : '—'}</span></div>
        <div className="scan-stage">
          <div className="scan-target">
            <div className="scan-corners" aria-hidden="true"><i /><i /><i /><i /></div>
            <div className="qr-card"><QrMark matrix={matrix} ink={ink} paper={paper} /></div>
          </div>
        </div>
        <div className="preview-footer"><p className={result.error ? 'error' : ''}>{result.error || (ready ? 'Votre code est prêt à être utilisé' : 'Ajoutez le contenu de votre code')}</p><div className="export-row"><button type="button" className="primary-button" disabled={!ready} onClick={downloadPng}><Download size={17} />Télécharger PNG</button><button type="button" className="secondary-button" disabled={!ready} onClick={downloadSvg}><FileCode2 size={17} />SVG</button><button type="button" className="icon-button" disabled={!ready} onClick={copyPng} aria-label="Copier le QR code"><Copy size={17} /></button></div><p className="notice" aria-live="polite">{notice}</p></div></section>
    </main>
  </div>;
}

createRoot(document.getElementById('root')).render(<AppBoundary><App /></AppBoundary>);

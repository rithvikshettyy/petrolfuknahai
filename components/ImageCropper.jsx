'use client';
import { Minus, Plus, RotateCcw, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

const MAX_ZOOM = 4;

// Modal cropper: drag to move, slider / wheel / +- keys to zoom, arrows to nudge.
// Resolves `onConfirm` with a File cropped to `output` size. `shape` only changes the guide ('circle' | 'rect').
export default function ImageCropper({ file, aspect = 1, shape = 'rect', output = { width: 800, height: 800 }, title = 'Crop photo', onCancel, onConfirm }) {
  const [src, setSrc] = useState(null);
  const [natural, setNatural] = useState(null);
  const [frame, setFrame] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const frameRef = useRef(null);
  const imgRef = useRef(null);
  const drag = useRef(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const measure = () => { const r = el.getBoundingClientRect(); setFrame({ w: r.width, h: r.height }); };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Focus the dialog and close on Escape.
  useEffect(() => {
    dialogRef.current?.focus();
    const onKey = e => { if (e.key === 'Escape') onCancel(); };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; };
  }, [onCancel]);

  const base = natural && frame ? Math.max(frame.w / natural.w, frame.h / natural.h) : 1;
  const scale = base * zoom;
  const dispW = natural ? natural.w * scale : 0;
  const dispH = natural ? natural.h * scale : 0;

  const clamp = useCallback((o, z = zoom) => {
    if (!natural || !frame) return o;
    const s = base * z;
    const maxX = Math.max(0, (natural.w * s - frame.w) / 2);
    const maxY = Math.max(0, (natural.h * s - frame.h) / 2);
    return { x: Math.min(maxX, Math.max(-maxX, o.x)), y: Math.min(maxY, Math.max(-maxY, o.y)) };
  }, [natural, frame, base, zoom]);

  // Keep the image covering the frame when the frame resizes.
  useEffect(() => { setOffset(o => clamp(o)); }, [clamp]);

  function setZoomClamped(z) {
    const next = Math.min(MAX_ZOOM, Math.max(1, z));
    // Zoom around the frame centre: scale the offset with the image.
    setOffset(o => clamp({ x: o.x * next / zoom, y: o.y * next / zoom }, next));
    setZoom(next);
  }

  function onPointerDown(e) {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, start: offset };
  }
  function onPointerMove(e) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    setOffset(clamp({ x: d.start.x + e.clientX - d.x, y: d.start.y + e.clientY - d.y }));
  }
  function onPointerUp(e) { if (drag.current?.id === e.pointerId) drag.current = null; }

  function onWheel(e) { setZoomClamped(zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08)); }

  function onFrameKey(e) {
    const step = e.shiftKey ? 30 : 8;
    const moves = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (moves[e.key]) { e.preventDefault(); setOffset(o => clamp({ x: o.x + moves[e.key][0], y: o.y + moves[e.key][1] })); }
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); setZoomClamped(zoom + 0.1); }
    else if (e.key === '-') { e.preventDefault(); setZoomClamped(zoom - 0.1); }
  }

  async function confirm() {
    if (!natural || !frame || busy) return;
    setBusy(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = output.width;
      canvas.height = output.height;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      const left = frame.w / 2 + offset.x - dispW / 2;
      const top = frame.h / 2 + offset.y - dispH / 2;
      ctx.drawImage(imgRef.current, -left / scale, -top / scale, frame.w / scale, frame.h / scale, 0, 0, output.width, output.height);
      let blob = await new Promise(r => canvas.toBlob(r, 'image/webp', 0.9));
      if (!blob || blob.type !== 'image/webp') blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.9));
      if (!blob) throw new Error('Could not process this image.');
      const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
      await onConfirm(new File([blob], `crop.${ext}`, { type: blob.type }));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="cropper-backdrop" onPointerDown={e => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="cropper" role="dialog" aria-modal="true" aria-labelledby="cropperTitle" tabIndex={-1} ref={dialogRef}>
        <header className="cropper-head">
          <h2 id="cropperTitle">{title}</h2>
          <button type="button" className="cropper-close" aria-label="Cancel" onClick={onCancel}><X aria-hidden="true" /></button>
        </header>

        <div
          className={'cropper-frame' + (shape === 'circle' ? ' circle' : '')}
          style={{ aspectRatio: String(aspect) }}
          ref={frameRef}
          tabIndex={0}
          aria-label="Image position. Drag, or use arrow keys to move and plus or minus to zoom."
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onWheel={onWheel}
          onKeyDown={onFrameKey}
        >
          {src && (
            // eslint-disable-next-line @next/next/no-img-element -- local blob URL
            <img
              ref={imgRef}
              src={src}
              alt=""
              draggable={false}
              onLoad={e => setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
              style={natural && frame ? { width: dispW, height: dispH, transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px)` } : { opacity: 0 }}
            />
          )}
          <span className="cropper-guide" aria-hidden="true" />
        </div>

        <div className="cropper-zoom">
          <button type="button" aria-label="Zoom out" onClick={() => setZoomClamped(zoom - 0.2)} disabled={zoom <= 1}><Minus aria-hidden="true" /></button>
          <input type="range" min="1" max={MAX_ZOOM} step="0.01" value={zoom} aria-label="Zoom" onChange={e => setZoomClamped(Number(e.target.value))} />
          <button type="button" aria-label="Zoom in" onClick={() => setZoomClamped(zoom + 0.2)} disabled={zoom >= MAX_ZOOM}><Plus aria-hidden="true" /></button>
          <button type="button" aria-label="Reset" className="cropper-reset" onClick={() => { setZoom(1); setOffset({ x: 0, y: 0 }); }}><RotateCcw aria-hidden="true" /></button>
        </div>
        <p className="cropper-hint">Drag to reposition. Scroll or use the slider to zoom.</p>

        <div className="cropper-actions">
          <button type="button" className="button outline" onClick={onCancel} disabled={busy}>CANCEL</button>
          <button type="button" className="button red" onClick={confirm} disabled={busy || !natural}>{busy ? 'SAVING…' : 'USE PHOTO'}</button>
        </div>
      </div>
    </div>
  );
}

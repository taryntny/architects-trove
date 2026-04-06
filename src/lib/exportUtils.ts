/** Serialises an SVG element to a string, inlining computed styles for portability. */
function serializeSvg(svgEl: SVGSVGElement): string {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  // Ensure explicit dimensions so viewers don't collapse it.
  if (!clone.getAttribute('width') || clone.getAttribute('width') === '100%') {
    const box = svgEl.getBoundingClientRect();
    clone.setAttribute('width', String(Math.round(box.width)));
    clone.setAttribute('height', String(Math.round(box.height)));
  }
  return new XMLSerializer().serializeToString(clone);
}

function triggerDownload(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Downloads the first SVG element found inside a container.
 * Works best with Mermaid diagrams where a pure <svg> is rendered.
 */
export function exportSvg(containerRef: React.RefObject<HTMLElement>, filename = 'diagram.svg') {
  const el = containerRef.current;
  if (!el) return;
  const svg = el.querySelector('svg');
  if (!svg) {
    alert('No SVG found in this diagram. Use PNG export or browser screenshot instead.');
    return;
  }
  const markup = serializeSvg(svg as SVGSVGElement);
  const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(URL.createObjectURL(blob), filename);
}

/**
 * Downloads the first SVG element found inside a container as a PNG image.
 */
export function exportPng(
  containerRef: React.RefObject<HTMLElement>,
  filename = 'diagram.png',
  scale = 2,
) {
  const el = containerRef.current;
  if (!el) return;
  const svg = el.querySelector('svg');
  if (!svg) {
    alert('No SVG found in this diagram. Use browser screenshot instead.');
    return;
  }
  const markup = serializeSvg(svg as SVGSVGElement);
  const box = svg.getBoundingClientRect();
  const w = Math.round(box.width * scale);
  const h = Math.round(box.height * scale);

  const img = new Image();
  const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    URL.revokeObjectURL(url);
    canvas.toBlob((pngBlob) => {
      if (!pngBlob) return;
      triggerDownload(URL.createObjectURL(pngBlob), filename);
    }, 'image/png');
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    alert('PNG export failed. Try SVG export or browser screenshot.');
  };
  img.src = url;
}

/** Copies the Mermaid source code to the clipboard. */
export async function copyMermaidSource(definition: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(definition);
    return true;
  } catch {
    const el = document.createElement('textarea');
    el.value = definition;
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  }
}

/** Copies the current URL (with hash) to the clipboard for sharing. */
export async function copyShareLink(): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(window.location.href);
    return true;
  } catch {
    return false;
  }
}

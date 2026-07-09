// ===== Export SVG =====
class ExportSVG {
  constructor(scene, coords) {
    this.scene = scene;
    this.coords = coords;
  }

  export() {
    const bounds = this.scene.getBounds();
    if (!bounds) {
      if (window.cmdLine) window.cmdLine.output('Nada para exportar.');
      return;
    }

    const padding = 50;
    const w = (bounds.maxX - bounds.minX) + padding * 2;
    const h = (bounds.maxY - bounds.minY) + padding * 2;
    const offsetX = -bounds.minX + padding;
    const offsetY = bounds.maxY - padding; // Flip Y for SVG

    let svg = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    svg += `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">\n`;
    svg += `  <g transform="translate(${offsetX}, ${offsetY}) scale(1, -1)">\n`;

    for (const obj of this.scene.objects) {
      if (!this.scene.isObjectVisible(obj)) continue;
      const layer = this.scene.layers[obj.layer];
      const color = obj.color || (layer ? layer.color : '#000000');
      const lw = obj.lineWidth || 1;

      svg += `    <!-- ${obj.type} id=${obj.id} -->\n`;
      switch (obj.type) {
        case 'line':
          svg += `    <line x1="${obj.x1}" y1="${obj.y1}" x2="${obj.x2}" y2="${obj.y2}" stroke="${color}" stroke-width="${lw}" stroke-linecap="round"/>\n`;
          break;
        case 'circle':
          svg += `    <circle cx="${obj.cx}" cy="${obj.cy}" r="${obj.r}" fill="none" stroke="${color}" stroke-width="${lw}"/>\n`;
          break;
        case 'rectangle': {
          const rx = Math.min(obj.x1, obj.x2), ry = Math.min(obj.y1, obj.y2);
          const rw = Math.abs(obj.x2 - obj.x1), rh = Math.abs(obj.y2 - obj.y1);
          svg += `    <rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="none" stroke="${color}" stroke-width="${lw}"/>\n`;
          break;
        }
        case 'polyline': {
          let d = `M ${obj.points[0].x} ${obj.points[0].y}`;
          for (let i = 1; i < obj.points.length; i++) {
            d += ` L ${obj.points[i].x} ${obj.points[i].y}`;
          }
          if (obj.closed) d += ' Z';
          svg += `    <path d="${d}" fill="none" stroke="${color}" stroke-width="${lw}" stroke-linejoin="round"/>\n`;
          break;
        }
        case 'polygon': {
          let d = `M ${obj.points[0].x} ${obj.points[0].y}`;
          for (let i = 1; i < obj.points.length; i++) {
            d += ` L ${obj.points[i].x} ${obj.points[i].y}`;
          }
          d += ' Z';
          svg += `    <path d="${d}" fill="none" stroke="${color}" stroke-width="${lw}" stroke-linejoin="round"/>\n`;
          break;
        }
        case 'arc':
          const largeArc = Math.abs(obj.endAngle - obj.startAngle) > Math.PI ? 1 : 0;
          svg += `    <path d="M ${obj.cx + obj.r * Math.cos(obj.startAngle)} ${obj.cy + obj.r * Math.sin(obj.startAngle)} A ${obj.r} ${obj.r} 0 ${largeArc} 0 ${obj.cx + obj.r * Math.cos(obj.endAngle)} ${obj.cy + obj.r * Math.sin(obj.endAngle)}" fill="none" stroke="${color}" stroke-width="${lw}"/>\n`;
          break;
        case 'dimension':
          svg += `    <g stroke="${color || '#CC0000'}" stroke-width="${lw}" fill="${color || '#CC0000'}">\n`;
          svg += `      <line x1="${obj.dimX1}" y1="${obj.dimY1}" x2="${obj.dimX2}" y2="${obj.dimY2}"/>\n`;
          if (obj.extX1 !== undefined) {
            svg += `      <line x1="${obj.p1x}" y1="${obj.p1y}" x2="${obj.extX1}" y2="${obj.extY1}" stroke-dasharray="4,3" stroke-width="${lw*0.5}"/>\n`;
          }
          if (obj.extX2 !== undefined) {
            svg += `      <line x1="${obj.p2x}" y1="${obj.p2y}" x2="${obj.extX2}" y2="${obj.extY2}" stroke-dasharray="4,3" stroke-width="${lw*0.5}"/>\n`;
          }
          svg += `      <text x="${obj.textX}" y="${obj.textY}" text-anchor="middle" dominant-baseline="middle" font-size="${obj.fontSize || 12}" font-family="monospace">${this._escapeXml(obj.label)}</text>\n`;
          svg += `    </g>\n`;
          break;
        case 'text':
          svg += `    <text x="${obj.x}" y="${obj.y}" font-size="${obj.size || 14}" fill="${color}" font-family="monospace">${this._escapeXml(obj.text)}</text>\n`;
          break;
      }
    }

    svg += `  </g>\n`;
    svg += `</svg>`;

    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = window.cadApp?.saveLoad?._fileName + '.svg' || 'desenho.svg';
    a.click();
    URL.revokeObjectURL(url);

    if (window.cmdLine) window.cmdLine.output('Exportado para SVG.');
  }

  _escapeXml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }
}

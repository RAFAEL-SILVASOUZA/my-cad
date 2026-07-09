// ===== Export PNG =====
class ExportPNG {
  constructor(canvas, scene, coords) {
    this.canvas = canvas;
    this.scene = scene;
    this.coords = coords;
  }

  export(scale = 1) {
    const bounds = this.scene.getBounds();
    if (!bounds) {
      if (window.cmdLine) window.cmdLine.output('Nada para exportar.');
      return;
    }

    const padding = 50 * scale;
    const w = Math.ceil((bounds.maxX - bounds.minX) * scale + padding * 2);
    const h = Math.ceil((bounds.maxY - bounds.minY) * scale + padding * 2);

    // Create offscreen canvas
    const offCanvas = document.createElement('canvas');
    offCanvas.width = w;
    offCanvas.height = h;
    const ctx = offCanvas.getContext('2d');

    // Background
    const bgColor = ColorUtil.cssVar('canvas-bg') || '#FFFFFF';
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);

    // Transform to fit bounds
    ctx.translate(padding, padding);
    ctx.scale(scale, -scale);
    ctx.translate(-bounds.minX, bounds.maxY);

    // Draw objects
    for (const obj of this.scene.objects) {
      if (!this.scene.isObjectVisible(obj)) continue;
      const layer = this.scene.layers[obj.layer];
      const color = obj.color || (layer ? layer.color : '#000000');
      const lw = (obj.lineWidth || 1) / scale;

      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (obj.lineStyle === 'dashed') ctx.setLineDash([6/scale, 4/scale]);
      else if (obj.lineStyle === 'dotted') ctx.setLineDash([2/scale, 4/scale]);
      else ctx.setLineDash([]);

      switch (obj.type) {
        case 'line':
          ctx.beginPath(); ctx.moveTo(obj.x1, obj.y1); ctx.lineTo(obj.x2, obj.y2); ctx.stroke();
          break;
        case 'circle':
          ctx.beginPath(); ctx.arc(obj.cx, obj.cy, obj.r, 0, Math.PI*2); ctx.stroke();
          break;
        case 'rectangle': {
          const rx=Math.min(obj.x1,obj.x2), ry=Math.min(obj.y1,obj.y2);
          ctx.strokeRect(rx, ry, Math.abs(obj.x2-obj.x1), Math.abs(obj.y2-obj.y1));
          break;
        }
        case 'polyline': case 'polygon': {
          ctx.beginPath();
          ctx.moveTo(obj.points[0].x, obj.points[0].y);
          for (let i = 1; i < obj.points.length; i++) ctx.lineTo(obj.points[i].x, obj.points[i].y);
          if (obj.closed || obj.type === 'polygon') ctx.closePath();
          ctx.stroke();
          break;
        }
        case 'arc':
          ctx.beginPath(); ctx.arc(obj.cx, obj.cy, obj.r, obj.startAngle, obj.endAngle); ctx.stroke();
          break;
        case 'dimension':
          // Dim line
          ctx.setLineDash([]);
          ctx.beginPath(); ctx.moveTo(obj.dimX1, obj.dimY1); ctx.lineTo(obj.dimX2, obj.dimY2); ctx.stroke();
          // Ext lines
          ctx.setLineDash([4/scale, 3/scale]);
          if (obj.extX1 !== undefined) { ctx.beginPath(); ctx.moveTo(obj.p1x, obj.p1y); ctx.lineTo(obj.extX1, obj.extY1); ctx.stroke(); }
          if (obj.extX2 !== undefined) { ctx.beginPath(); ctx.moveTo(obj.p2x, obj.p2y); ctx.lineTo(obj.extX2, obj.extY2); ctx.stroke(); }
          ctx.setLineDash([]);
          // Text
          const fs = Math.max(10/scale, obj.fontSize || 12/scale);
          ctx.font = `${fs}px Consolas, monospace`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(obj.label, obj.textX, obj.textY);
          break;
        case 'text': {
          const fs = Math.max(8/scale, obj.size || 14/scale);
          ctx.font = `${fs}px Consolas, monospace`;
          ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
          ctx.fillText(obj.text, obj.x, obj.y);
          break;
        }
      }
    }

    // Download
    offCanvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = (window.cadApp?.saveLoad?._fileName || 'desenho') + `_${scale}x.png`;
      a.click();
      URL.revokeObjectURL(url);
    });

    if (window.cmdLine) window.cmdLine.output(`Exportado para PNG (${scale}x).`);
  }
}

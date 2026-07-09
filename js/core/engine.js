// ===== Rendering Engine =====
// Main Canvas 2D rendering engine
class Engine {
  constructor(canvas, scene, coords) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scene = scene;
    this.coords = coords;
    this.grid = null;        // Set by Grid feature
    this.osnap = null;       // Set by OSNAP feature
    this.autocomplete = null; // Set by Autocomplete feature

    this._currentTool = null;
    this._mouseWorld = { x: 0, y: 0 };
    this._mouseScreen = { x: 0, y: 0 };
    this._lastPoint = null;
    this._orthoMode = false;
    this._shiftHeld = false;

    // Setup device pixel ratio
    this._setupCanvas();
    window.addEventListener('resize', () => this._setupCanvas());
  }

  _setupCanvas() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.canvas.style.width = rect.width + 'px';
    this.canvas.style.height = rect.height + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this._width = rect.width;
    this._height = rect.height;
  }

  // ===== Main Render Loop =====
  render() {
    const ctx = this.ctx;
    const w = this._width, h = this._height;

    // Clear
    ctx.clearRect(0, 0, w, h);

    // Draw grid
    if (this.grid && this.grid.enabled) {
      this.grid.draw(ctx, this.coords, w, h);
    }

    // Draw all objects
    ctx.save();
    this._applyTransform(ctx);
    for (const obj of this.scene.objects) {
      if (!this.scene.isObjectVisible(obj)) continue;
      this.drawObject(ctx, obj);
    }
    ctx.restore();

    // Draw selection highlights
    ctx.save();
    this._applyTransform(ctx);
    for (const obj of this.scene.selected) {
      this.drawSelection(ctx, obj);
    }
    ctx.restore();

    // Draw tool preview (ghost lines, etc.)
    if (this._currentTool && this._currentTool.preview) {
      ctx.save();
      this._applyTransform(ctx);
      this._currentTool.preview(ctx, this);
      ctx.restore();
    }

    // Draw OSNAP indicators
    if (this.osnap && this.osnap.enabled && this.osnap.currentSnap) {
      ctx.save();
      this._applyTransform(ctx);
      this.osnap.drawIndicator(ctx, this.osnap.currentSnap);
      ctx.restore();
    }

    // Draw autocomplete preview
    if (this.autocomplete) {
      ctx.save();
      this._applyTransform(ctx);
      this.autocomplete.drawPreview(ctx, this);
      ctx.restore();
    }

    requestAnimationFrame(() => this.render());
  }

  _applyTransform(ctx) {
    const rect = this.canvas.getBoundingClientRect();
    ctx.translate(this.coords.offsetX, this.coords.offsetY);
    ctx.scale(this.coords.scale, -this.coords.scale);
  }

  // ===== Object Drawing =====
  drawObject(ctx, obj) {
    const layer = this.scene.layers[obj.layer];
    const color = obj.color || (layer ? layer.color : '#FFFFFF');
    const lw = obj.lineWidth || 1;

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw / this.coords.scale; // Scale-independent line width
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Line style
    if (obj.lineStyle === 'dashed') {
      ctx.setLineDash([6 / this.coords.scale, 4 / this.coords.scale]);
    } else if (obj.lineStyle === 'dotted') {
      ctx.setLineDash([2 / this.coords.scale, 4 / this.coords.scale]);
    } else {
      ctx.setLineDash([]);
    }

    switch (obj.type) {
      case 'line': this._drawLine(ctx, obj); break;
      case 'polyline': this._drawPolyline(ctx, obj); break;
      case 'circle': this._drawCircle(ctx, obj); break;
      case 'rectangle': this._drawRectangle(ctx, obj); break;
      case 'arc': this._drawArc(ctx, obj); break;
      case 'polygon': this._drawPolygon(ctx, obj); break;
      case 'dimension': this._drawDimension(ctx, obj); break;
      case 'text': this._drawText(ctx, obj); break;
    }

    ctx.setLineDash([]);
  }

  _drawLine(ctx, obj) {
    ctx.beginPath();
    ctx.moveTo(obj.x1, obj.y1);
    ctx.lineTo(obj.x2, obj.y2);
    ctx.stroke();
  }

  _drawPolyline(ctx, obj) {
    if (obj.points.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(obj.points[0].x, obj.points[0].y);
    for (let i = 1; i < obj.points.length; i++) {
      ctx.lineTo(obj.points[i].x, obj.points[i].y);
    }
    if (obj.closed) ctx.closePath();
    ctx.stroke();
  }

  _drawCircle(ctx, obj) {
    ctx.beginPath();
    ctx.arc(obj.cx, obj.cy, obj.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  _drawRectangle(ctx, obj) {
    const x = Math.min(obj.x1, obj.x2);
    const y = Math.min(obj.y1, obj.y2);
    const w = Math.abs(obj.x2 - obj.x1);
    const h = Math.abs(obj.y2 - obj.y1);
    ctx.strokeRect(x, y, w, h);
  }

  _drawArc(ctx, obj) {
    ctx.beginPath();
    ctx.arc(obj.cx, obj.cy, obj.r, obj.startAngle, obj.endAngle, obj.counterclockwise || false);
    ctx.stroke();
  }

  _drawPolygon(ctx, obj) {
    if (obj.points.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(obj.points[0].x, obj.points[0].y);
    for (let i = 1; i < obj.points.length; i++) {
      ctx.lineTo(obj.points[i].x, obj.points[i].y);
    }
    ctx.closePath();
    ctx.stroke();
  }

  _drawDimension(ctx, obj) {
    const dimColor = obj.color || '#FF6666';
    const lw = obj.lineWidth || 1;
    const arrowSize = 8 / this.coords.scale;

    ctx.strokeStyle = dimColor;
    ctx.fillStyle = dimColor;
    ctx.lineWidth = lw / this.coords.scale;
    ctx.setLineDash([]);

    // Extension lines (dashed)
    ctx.setLineDash([4 / this.coords.scale, 3 / this.coords.scale]);
    ctx.lineWidth = (0.5 * lw) / this.coords.scale;

    // Ext line 1
    if (obj.extX1 !== undefined) {
      ctx.beginPath();
      ctx.moveTo(obj.p1x, obj.p1y);
      ctx.lineTo(obj.extX1, obj.extY1);
      ctx.stroke();
    }

    // Ext line 2
    if (obj.extX2 !== undefined) {
      ctx.beginPath();
      ctx.moveTo(obj.p2x, obj.p2y);
      ctx.lineTo(obj.extX2, obj.extY2);
      ctx.stroke();
    }

    ctx.setLineDash([]);
    ctx.lineWidth = lw / this.coords.scale;

    // Dimension line
    ctx.beginPath();
    ctx.moveTo(obj.dimX1, obj.dimY1);
    ctx.lineTo(obj.dimX2, obj.dimY2);
    ctx.stroke();

    // Arrows
    this._drawArrow(ctx, obj.dimX1, obj.dimY1, obj.dimX2, obj.dimY2, arrowSize);
    this._drawArrow(ctx, obj.dimX2, obj.dimY2, obj.dimX1, obj.dimY1, arrowSize);

    // Text
    const fontSize = Math.max(10 / this.coords.scale, obj.fontSize || 12 / this.coords.scale);
    ctx.font = `${fontSize}px Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(obj.label, obj.textX, obj.textY);
  }

  _drawArrow(ctx, fromX, fromY, toX, toY, size) {
    const angle = MathUtil.angle(fromX, fromY, toX, toY);
    const a1 = angle + Math.PI * 0.8;
    const a2 = angle - Math.PI * 0.8;

    ctx.beginPath();
    ctx.moveTo(toX, toY);
    ctx.lineTo(toX + size * Math.cos(a1), toY + size * Math.sin(a1));
    ctx.moveTo(toX, toY);
    ctx.lineTo(toX + size * Math.cos(a2), toY + size * Math.sin(a2));
    ctx.stroke();
  }

  _drawText(ctx, obj) {
    const fontSize = Math.max(8 / this.coords.scale, obj.size || 14 / this.coords.scale);
    ctx.font = `${fontSize}px Consolas, monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(obj.text, obj.x, obj.y);
  }

  // ===== Selection Drawing =====
  drawSelection(ctx, obj) {
    const selColor = ColorUtil.cssVar('selection-color') || '#4DA6FF';
    const lw = 1.5 / this.coords.scale;

    ctx.save();
    ctx.strokeStyle = selColor;
    ctx.fillStyle = selColor;
    ctx.lineWidth = lw;
    ctx.setLineDash([4 / this.coords.scale, 3 / this.coords.scale]);

    switch (obj.type) {
      case 'line':
        // Draw handles at endpoints
        this._drawHandle(ctx, obj.x1, obj.y1);
        this._drawHandle(ctx, obj.x2, obj.y2);
        // Highlight line
        ctx.beginPath();
        ctx.moveTo(obj.x1, obj.y1);
        ctx.lineTo(obj.x2, obj.y2);
        ctx.stroke();
        break;
      case 'circle':
        ctx.beginPath();
        ctx.arc(obj.cx, obj.cy, obj.r, 0, Math.PI * 2);
        ctx.stroke();
        this._drawHandle(ctx, obj.cx, obj.cy); // Center handle
        this._drawHandle(ctx, obj.cx + obj.r, obj.cy); // Radius handle
        break;
      case 'rectangle':
        const x = Math.min(obj.x1, obj.x2), y = Math.min(obj.y1, obj.y2);
        const w = Math.abs(obj.x2 - obj.x1), h = Math.abs(obj.y2 - obj.y1);
        ctx.strokeRect(x, y, w, h);
        this._drawHandle(ctx, x, y);
        this._drawHandle(ctx, x + w, y);
        this._drawHandle(ctx, x, y + h);
        this._drawHandle(ctx, x + w, y + h);
        break;
      case 'polyline':
      case 'polygon':
        for (const p of obj.points) {
          this._drawHandle(ctx, p.x, p.y);
        }
        ctx.beginPath();
        ctx.moveTo(obj.points[0].x, obj.points[0].y);
        for (let i = 1; i < obj.points.length; i++) {
          ctx.lineTo(obj.points[i].x, obj.points[i].y);
        }
        if (obj.closed || obj.type === 'polygon') ctx.closePath();
        ctx.stroke();
        break;
      case 'arc':
        ctx.beginPath();
        ctx.arc(obj.cx, obj.cy, obj.r, obj.startAngle, obj.endAngle);
        ctx.stroke();
        this._drawHandle(ctx, obj.cx, obj.cy);
        break;
      case 'dimension':
        // Highlight dimension line
        ctx.beginPath();
        ctx.moveTo(obj.dimX1, obj.dimY1);
        ctx.lineTo(obj.dimX2, obj.dimY2);
        ctx.stroke();
        this._drawHandle(ctx, obj.p1x, obj.p1y);
        this._drawHandle(ctx, obj.p2x, obj.p2y);
        break;
      case 'text':
        this._drawHandle(ctx, obj.x, obj.y);
        break;
    }

    ctx.restore();
  }

  _drawHandle(ctx, x, y) {
    const s = 4 / this.coords.scale;
    ctx.setLineDash([]);
    ctx.strokeRect(x - s, y - s, s * 2, s * 2);
    ctx.fillRect(x - s * 0.5, y - s * 0.5, s, s);
  }

  // ===== Utility Methods =====
  setTool(tool) {
    this._currentTool = tool;
  }

  getMouseWorld() {
    return this._mouseWorld;
  }

  setMouseWorld(x, y) {
    this._mouseWorld = { x, y };
  }

  setLastPoint(x, y) {
    this._lastPoint = { x, y };
  }

  getLastPoint() {
    return this._lastPoint;
  }

  setOrthoMode(enabled) {
    this._orthoMode = enabled;
  }

  isOrthoMode() {
    return this._orthoMode;
  }

  setShiftHeld(state) {
    this._shiftHeld = state;
  }

  // Constrain a point based on ortho/shift
  constrainPoint(px, py, baseX, baseY) {
    if (this._shiftHeld) {
      return MathUtil.constrainSnapAngle(px, py, baseX, baseY, 45);
    }
    if (this._orthoMode) {
      return MathUtil.constrainOrtho(px, py, baseX, baseY);
    }
    return { x: px, y: py };
  }

  // Get theme-aware colors for drawing
  getCanvasBg() {
    return ColorUtil.cssVar('canvas-bg') || '#2B2B2B';
  }

  getGridColor() {
    return ColorUtil.cssVar('grid-color') || '#3A3A3A';
  }

  getGhostColor() {
    return ColorUtil.cssVar('ghost-color') || '#888888';
  }

  getSnapColor() {
    return ColorUtil.cssVar('snap-color') || '#00FF00';
  }

  getDimColor() {
    return ColorUtil.cssVar('dimension-color') || '#FF6666';
  }

  getSelectionColor() {
    return ColorUtil.cssVar('selection-color') || '#4DA6FF';
  }

  getTextPrimary() {
    return ColorUtil.cssVar('text-primary') || '#E0E0E0';
  }
}

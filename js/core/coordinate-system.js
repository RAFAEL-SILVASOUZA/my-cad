// ===== Coordinate System =====
// Manages world-to-screen and screen-to-world transformations
class CoordinateSystem {
  constructor(canvas) {
    this.canvas = canvas;
    // Camera state
    this.offsetX = 0;       // World origin offset in screen coords
    this.offsetY = 0;
    this.scale = 1;         // Pixels per world unit
    this.originX = 0;       // World X origin
    this.originY = 0;       // World Y origin (inverted - bottom of canvas)

    this._init();
  }

  _init() {
    const rect = this.canvas.getBoundingClientRect();
    this.offsetX = 0;
    this.offsetY = rect.height / 2;
    this.scale = 1;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = rect.width * window.devicePixelRatio;
    this.canvas.height = rect.height * window.devicePixelRatio;
    this.canvas.style.width = rect.width + 'px';
    this.canvas.style.height = rect.height + 'px';
  }

  // Screen (pixel) to world coordinates
  screenToWorld(sx, sy) {
    const rect = this.canvas.getBoundingClientRect();
    const px = sx - rect.left;
    const py = sy - rect.top;
    return {
      x: (px - this.offsetX) / this.scale + this.originX,
      y: -(py - this.offsetY) / this.scale + this.originY
    };
  }

  // World to screen coordinates
  worldToScreen(wx, wy) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (wx - this.originX) * this.scale + this.offsetX,
      y: -(wy - this.originY) * this.scale + this.offsetY
    };
  }

  // Zoom at a specific screen point
  zoomAt(sx, sy, factor) {
    const worldBefore = this.screenToWorld(sx, sy);
    this.scale *= factor;
    this.scale = Math.max(0.01, Math.min(1000, this.scale));
    // Adjust offset so the world point under cursor stays fixed
    const rect = this.canvas.getBoundingClientRect();
    const px = sx - rect.left;
    const py = sy - rect.top;
    this.offsetX = px - (worldBefore.x - this.originX) * this.scale;
    this.offsetY = py + (worldBefore.y - this.originY) * this.scale;
  }

  // Pan by screen delta
  pan(dx, dy) {
    this.offsetX += dx;
    this.offsetY += dy;
  }

  // Fit all objects to view
  zoomExtents(scene) {
    const bounds = scene.getBounds();
    if (!bounds) return;

    const rect = this.canvas.getBoundingClientRect();
    const cw = rect.width, ch = rect.height;
    const bw = bounds.maxX - bounds.minX || 1;
    const bh = bounds.maxY - bounds.minY || 1;

    const padding = 40;
    this.scale = Math.min(
      (cw - padding * 2) / bw,
      (ch - padding * 2) / bh
    );

    // Center on objects
    const cx = (bounds.minX + bounds.maxX) / 2;
    const cy = (bounds.minY + bounds.maxY) / 2;
    this.originX = cx;
    this.originY = cy;
    this.offsetX = cw / 2;
    this.offsetY = ch / 2;
  }

  // Get current zoom percentage
  getZoomPercent() {
    return Math.round(this.scale * 100);
  }
}

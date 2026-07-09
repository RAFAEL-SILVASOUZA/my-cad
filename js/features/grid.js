// ===== Grid Feature =====
class Grid {
  constructor() {
    this.enabled = true;
    this.snapEnabled = false;
    this.spacing = 20;       // World units between grid lines
    this.majorEvery = 5;     // Major grid line every N lines
    this._snapTolerance = 10; // Screen pixels for snap
  }

  draw(ctx, coords, w, h) {
    const gridColor = ColorUtil.cssVar('grid-color');
    const dpr = window.devicePixelRatio || 1;

    // Calculate visible world bounds
    const topLeft = coords.screenToWorld(0, 0);
    const bottomRight = coords.screenToWorld(w * dpr, h * dpr);

    const minX = Math.floor(topLeft.x / this.spacing) * this.spacing;
    const maxX = Math.ceil(bottomRight.x / this.spacing) * this.spacing;
    const minY = Math.floor(bottomRight.y / this.spacing) * this.spacing;
    const maxY = Math.ceil(topLeft.y / this.spacing) * this.spacing;

    ctx.save();
    ctx.lineWidth = 0.5 / coords.scale;

    // Minor grid lines
    ctx.strokeStyle = gridColor || '#3A3A3A';
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    for (let x = minX; x <= maxX; x += this.spacing) {
      const isMajor = Math.round(x / this.spacing) % this.majorEvery === 0;
      if (isMajor) continue; // Draw major lines separately
      const screen = coords.worldToScreen(x, 0);
      ctx.moveTo(screen.x, 0);
      ctx.lineTo(screen.x, h * dpr);
    }
    for (let y = minY; y <= maxY; y += this.spacing) {
      const isMajor = Math.round(y / this.spacing) % this.majorEvery === 0;
      if (isMajor) continue;
      const screen = coords.worldToScreen(0, y);
      ctx.moveTo(0, screen.y);
      ctx.lineTo(w * dpr, screen.y);
    }
    ctx.stroke();

    // Major grid lines
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 1 / coords.scale;
    ctx.beginPath();
    for (let x = minX; x <= maxX; x += this.spacing) {
      if (Math.round(x / this.spacing) % this.majorEvery !== 0) continue;
      const screen = coords.worldToScreen(x, 0);
      ctx.moveTo(screen.x, 0);
      ctx.lineTo(screen.x, h * dpr);
    }
    for (let y = minY; y <= maxY; y += this.spacing) {
      if (Math.round(y / this.spacing) % this.majorEvery !== 0) continue;
      const screen = coords.worldToScreen(0, y);
      ctx.moveTo(0, screen.y);
      ctx.lineTo(w * dpr, screen.y);
    }
    ctx.stroke();

    ctx.restore();
  }

  // Snap a world point to the nearest grid point
  snapToWorld(wx, wy) {
    if (!this.snapEnabled) return { x: wx, y: wy };
    const sx = Math.round(wx / this.spacing) * this.spacing;
    const sy = Math.round(wy / this.spacing) * this.spacing;
    return { x: sx, y: sy };
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  toggleSnap() {
    this.snapEnabled = !this.snapEnabled;
    return this.snapEnabled;
  }
}

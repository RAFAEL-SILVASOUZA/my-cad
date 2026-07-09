// ===== Arc Tool =====
class ArcTool extends Tool {
  constructor() {
    super('arc', 'Arco');
    this.isDrawingTool = true;
    this._state = 'start'; // start, end
    this._startPoint = null;
    this._center = null;
  }

  activate(engine) {
    this._state = 'start';
    if (window.cmdLine) window.cmdLine.prompt('Especifique ponto inicial do arco:');
  }

  deactivate(engine) {
    this._state = 'start';
    this._startPoint = null;
    this._center = null;
  }

  onMouseDown(e, engine) {
    const world = this._getSnapPoint(e, engine);

    if (this._state === 'start') {
      this._startPoint = { x: world.x, y: world.y };
      this._state = 'end';
      if (window.cmdLine) window.cmdLine.prompt('Especifique ponto final do arco:');
    } else if (this._state === 'end') {
      // Calculate arc from start, end, and radius (implied by chord)
      const mid = MathUtil.midpoint(this._startPoint.x, this._startPoint.y, world.x, world.y);
      const chordLen = MathUtil.dist(this._startPoint.x, this._startPoint.y, world.x, world.y);

      if (chordLen < 1) return;

      // Use perpendicular bisector to find center
      const angle = MathUtil.angle(this._startPoint.x, this._startPoint.y, world.x, world.y);
      const perpAngle = angle + Math.PI / 2;
      const radius = chordLen / 2 / Math.cos(Math.PI / 4); // 45-degree arc by default
      const distToCenter = Math.sqrt(radius * radius - (chordLen / 2) ** 2);

      this._center = {
        x: mid.x + distToCenter * Math.cos(perpAngle),
        y: mid.y + distToCenter * Math.sin(perpAngle)
      };

      const startAngle = MathUtil.angle(this._center.x, this._center.y, this._startPoint.x, this._startPoint.y);
      const endAngle = MathUtil.angle(this._center.x, this._center.y, world.x, world.y);

      const obj = engine.scene.createObject('arc', {
        cx: this._center.x, cy: this._center.y,
        r: radius,
        startAngle: startAngle,
        endAngle: endAngle,
        counterclockwise: false
      });
      engine.undoRedo.push('draw-arc');
      if (window.cmdLine) window.cmdLine.output(`Arco criado (raio: ${radius.toFixed(2)}).`);

      this._state = 'start';
      this._startPoint = null;
      this._center = null;
    }
  }

  onMouseMove(e, engine) {
    const world = this._getSnapPoint(e, engine);
    engine.setMouseWorld(world.x, world.y);

    if (window.updateDeltaDisplay && this._startPoint) {
      const dist = MathUtil.dist(this._startPoint.x, this._startPoint.y, world.x, world.y);
      const ang = MathUtil.radToDeg(MathUtil.angle(this._startPoint.x, this._startPoint.y, world.x, world.y));
      window.updateDeltaDisplay(dist, ang);
    }

    if (engine.osnap && engine.osnap.enabled) {
      engine.osnap.currentSnap = engine.osnap.findSnap(world.x, world.y);
    }
  }

  onKey(e, engine) {
    if (e.key === 'Escape') {
      this._state = 'start';
      this._startPoint = null;
      this._center = null;
      if (window.cmdLine) window.cmdLine.output('Comando cancelado.');
    }
  }

  preview(ctx, engine) {
    if (!this._startPoint) return;
    const world = engine.getMouseWorld();
    const ghostColor = engine.getGhostColor();

    ctx.save();
    ctx.strokeStyle = ghostColor;
    ctx.lineWidth = 1 / engine.coords.scale;
    ctx.setLineDash([6 / engine.coords.scale, 4 / engine.coords.scale]);

    if (this._state === 'end') {
      // Preview arc
      const mid = MathUtil.midpoint(this._startPoint.x, this._startPoint.y, world.x, world.y);
      const chordLen = MathUtil.dist(this._startPoint.x, this._startPoint.y, world.x, world.y);
      if (chordLen > 1) {
        const angle = MathUtil.angle(this._startPoint.x, this._startPoint.y, world.x, world.y);
        const perpAngle = angle + Math.PI / 2;
        const radius = chordLen / 2 / Math.cos(Math.PI / 4);
        const distToCenter = Math.sqrt(radius * radius - (chordLen / 2) ** 2);
        const center = {
          x: mid.x + distToCenter * Math.cos(perpAngle),
          y: mid.y + distToCenter * Math.sin(perpAngle)
        };
        const startAngle = MathUtil.angle(center.x, center.y, this._startPoint.x, this._startPoint.y);
        const endAngle = MathUtil.angle(center.x, center.y, world.x, world.y);

        ctx.beginPath();
        ctx.arc(center.x, center.y, radius, startAngle, endAngle);
        ctx.stroke();
      }
    }

    // Start point marker
    ctx.setLineDash([]);
    ctx.fillStyle = ghostColor;
    ctx.beginPath();
    ctx.arc(this._startPoint.x, this._startPoint.y, 3 / engine.coords.scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _getSnapPoint(e, engine) {
    let world = engine.coords.screenToWorld(e.clientX, e.clientY);
    if (engine.osnap && engine.osnap.enabled) {
      const snap = engine.osnap.findSnap(world.x, world.y);
      if (snap) world = { x: snap.x, y: snap.y };
    }
    if (engine.grid && engine.grid.snapEnabled) {
      world = engine.grid.snapToWorld(world.x, world.y);
    }
    return world;
  }
}

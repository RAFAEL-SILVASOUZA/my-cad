// ===== Polyline Tool =====
class PolylineTool extends Tool {
  constructor() {
    super('polyline', 'Polilinha');
    this.isDrawingTool = true;
    this._points = [];
    this._currentEnd = null;
  }

  activate(engine) {
    this._points = [];
    if (window.cmdLine) window.cmdLine.prompt('Especifique primeiro ponto da polilinha:');
  }

  deactivate(engine) {
    engine.autocomplete?.clear();
  }

  onMouseDown(e, engine) {
    const world = this._getSnapPoint(e, engine);

    // Check if we should close the polyline
    if (this._points.length >= 3 && engine.autocomplete.checkClose(this._points[0], world)) {
      this._finishPolyline(engine, true);
      return;
    }

    if (this._points.length === 0) {
      this._points.push({ x: world.x, y: world.y });
      if (window.cmdLine) window.cmdLine.prompt('Especifique próximo ponto (Enter para finalizar):');
    } else {
      this._points.push({ x: world.x, y: world.y });
    }

    engine.setLastPoint(world.x, world.y);
  }

  onMouseMove(e, engine) {
    const world = this._getSnapPoint(e, engine);
    engine.setMouseWorld(world.x, world.y);
    this._currentEnd = world;

    // Update delta display
    if (this._points.length > 0 && window.updateDeltaDisplay) {
      const last = this._points[this._points.length - 1];
      const dist = MathUtil.dist(last.x, last.y, world.x, world.y);
      const ang = MathUtil.radToDeg(MathUtil.angle(last.x, last.y, world.x, world.y));
      window.updateDeltaDisplay(dist, ang);
    }

    // Check close indicator
    if (this._points.length >= 3) {
      const canClose = engine.autocomplete.checkClose(this._points[0], world);
      engine.autocomplete.setCloseIndicator(canClose ? this._points[0] : null);
    }

    // Guides
    if (engine.autocomplete && this._points.length > 0) {
      const last = this._points[this._points.length - 1];
      const guides = engine.autocomplete.findGuides(world.x, world.y, last);
      engine.autocomplete.setGuides(guides.length > 0 ? guides : null);
    }

    // OSNAP
    if (engine.osnap && engine.osnap.enabled) {
      engine.osnap.currentSnap = engine.osnap.findSnap(world.x, world.y);
    }
  }

  onKey(e, engine) {
    if (e.key === 'Enter' || e.key === ' ') {
      if (this._points.length >= 2) {
        this._finishPolyline(engine, false);
      }
    }
    if (e.key === 'Escape') {
      this._points = [];
      engine.autocomplete?.clear();
      if (window.cmdLine) window.cmdLine.output('Polilinha cancelada.');
    }
  }

  preview(ctx, engine) {
    if (this._points.length === 0) return;
    const ghostColor = engine.getGhostColor();
    const world = this._currentEnd || engine.getMouseWorld();

    ctx.save();

    // Draw existing segments solid
    ctx.strokeStyle = engine.getTextPrimary();
    ctx.lineWidth = 1.5 / engine.coords.scale;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(this._points[0].x, this._points[0].y);
    for (let i = 1; i < this._points.length; i++) {
      ctx.lineTo(this._points[i].x, this._points[i].y);
    }
    ctx.stroke();

    // Draw preview segment dashed
    ctx.strokeStyle = ghostColor;
    ctx.setLineDash([6 / engine.coords.scale, 4 / engine.coords.scale]);
    ctx.beginPath();
    ctx.moveTo(this._points[this._points.length - 1].x, this._points[this._points.length - 1].y);
    ctx.lineTo(world.x, world.y);
    ctx.stroke();

    // Draw point markers
    ctx.setLineDash([]);
    ctx.fillStyle = ghostColor;
    for (const p of this._points) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3 / engine.coords.scale, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _finishPolyline(engine, closed) {
    if (this._points.length < 2) return;

    const obj = engine.scene.createObject('polyline', {
      points: [...this._points],
      closed: closed
    });
    engine.undoRedo.push('draw-polyline');

    if (window.cmdLine) {
      window.cmdLine.output(`Polilinha criada com ${this._points.length} pontos${closed ? ' (fechada)' : ''}.`);
    }

    this._points = [];
    engine.autocomplete?.clear();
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

    if (this._points.length > 0) {
      const last = this._points[this._points.length - 1];
      world = engine.constrainPoint(world.x, world.y, last.x, last.y);
    }

    return world;
  }
}

// ===== Line Tool =====
class LineTool extends Tool {
  constructor() {
    super('line', 'Linha');
    this.isDrawingTool = true;
    this._state = 'waiting'; // waiting, drawing
    this._startPoint = null;
    this._currentEnd = null;
  }

  activate(engine) {
    if (window.cmdLine) window.cmdLine.prompt('Especifique primeiro ponto:');
  }

  onMouseDown(e, engine) {
    const world = this._getSnapPoint(e, engine);

    if (this._state === 'waiting') {
      this._startPoint = { x: world.x, y: world.y };
      this._state = 'drawing';
      engine.setLastPoint(world.x, world.y);
      if (window.cmdLine) window.cmdLine.prompt('Especifique próximo ponto:');
    } else if (this._state === 'drawing') {
      // Create the line
      const obj = engine.scene.createObject('line', {
        x1: this._startPoint.x, y1: this._startPoint.y,
        x2: world.x, y2: world.y
      });
      engine.undoRedo.push('draw-line');

      // Continue drawing from this point
      this._startPoint = { x: world.x, y: world.y };
      engine.setLastPoint(world.x, world.y);
    }
  }

  onMouseMove(e, engine) {
    const world = this._getSnapPoint(e, engine);
    engine.setMouseWorld(world.x, world.y);

    // Update delta display
    if (this._startPoint && window.updateDeltaDisplay) {
      const dist = MathUtil.dist(this._startPoint.x, this._startPoint.y, world.x, world.y);
      const ang = MathUtil.radToDeg(MathUtil.angle(this._startPoint.x, this._startPoint.y, world.x, world.y));
      window.updateDeltaDisplay(dist, ang);
    }

    // Check for autocomplete guides
    if (engine.autocomplete && this._startPoint) {
      const guides = engine.autocomplete.findGuides(world.x, world.y, this._startPoint);
      engine.autocomplete.setGuides(guides.length > 0 ? guides : null);
    }

    // OSNAP indicator
    if (engine.osnap && engine.osnap.enabled) {
      engine.osnap.currentSnap = engine.osnap.findSnap(world.x, world.y);
    }
  }

  onMouseUp(e, engine) {}

  onKey(e, engine) {
    if ((e.key === 'Escape')) {
      this._state = 'waiting';
      this._startPoint = null;
      engine.autocomplete?.clear();
      if (window.cmdLine) window.cmdLine.output('Comando cancelado.');
    }
    if (e.key === 'Enter' && this._state === 'waiting') {
      // Repeat: start from last point
      const lp = engine.getLastPoint();
      if (lp) {
        this._startPoint = { ...lp };
        this._state = 'drawing';
        if (window.cmdLine) window.cmdLine.prompt('Especifique próximo ponto:');
      }
    }
  }

  preview(ctx, engine) {
    if (this._state === 'drawing' && this._startPoint) {
      const world = engine.getMouseWorld();
      const ghostColor = engine.getGhostColor();

      ctx.save();
      ctx.strokeStyle = ghostColor;
      ctx.lineWidth = 1 / engine.coords.scale;
      ctx.setLineDash([6 / engine.coords.scale, 4 / engine.coords.scale]);
      ctx.beginPath();
      ctx.moveTo(this._startPoint.x, this._startPoint.y);
      ctx.lineTo(world.x, world.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw start point marker
      const size = 3 / engine.coords.scale;
      ctx.fillStyle = ghostColor;
      ctx.beginPath();
      ctx.arc(this._startPoint.x, this._startPoint.y, size, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  _getSnapPoint(e, engine) {
    let world = engine.coords.screenToWorld(e.clientX, e.clientY);

    // Apply OSNAP
    if (engine.osnap && engine.osnap.enabled) {
      const snap = engine.osnap.findSnap(world.x, world.y);
      if (snap) world = { x: snap.x, y: snap.y };
    }

    // Apply grid snap
    if (engine.grid && engine.grid.snapEnabled) {
      world = engine.grid.snapToWorld(world.x, world.y);
    }

    // Apply angle constraint
    if (this._startPoint) {
      world = engine.constrainPoint(world.x, world.y, this._startPoint.x, this._startPoint.y);
    }

    return world;
  }
}

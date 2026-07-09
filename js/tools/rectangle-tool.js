// ===== Rectangle Tool =====
class RectangleTool extends Tool {
  constructor() {
    super('rectangle', 'Retângulo');
    this.isDrawingTool = true;
    this._startPoint = null;
  }

  activate(engine) {
    if (window.cmdLine) window.cmdLine.prompt('Especifique canto do retângulo:');
  }

  onMouseDown(e, engine) {
    const world = this._getSnapPoint(e, engine);

    if (!this._startPoint) {
      this._startPoint = { x: world.x, y: world.y };
      if (window.cmdLine) window.cmdLine.prompt('Especifique canto oposto:');
    } else {
      const w = Math.abs(world.x - this._startPoint.x);
      const h = Math.abs(world.y - this._startPoint.y);
      if (w > 0.5 && h > 0.5) {
        const obj = engine.scene.createObject('rectangle', {
          x1: this._startPoint.x, y1: this._startPoint.y,
          x2: world.x, y2: world.y
        });
        engine.undoRedo.push('draw-rectangle');
        if (window.cmdLine) window.cmdLine.output(`Retângulo criado (${w.toFixed(1)} x ${h.toFixed(1)}).`);
      }
      this._startPoint = null;
    }
  }

  onMouseMove(e, engine) {
    const world = this._getSnapPoint(e, engine);
    engine.setMouseWorld(world.x, world.y);

    if (this._startPoint && window.updateDeltaDisplay) {
      const w = Math.abs(world.x - this._startPoint.x);
      const h = Math.abs(world.y - this._startPoint.y);
      window.updateDeltaDisplay(Math.sqrt(w * w + h * h), MathUtil.radToDeg(MathUtil.angle(this._startPoint.x, this._startPoint.y, world.x, world.y)));
    }

    if (engine.osnap && engine.osnap.enabled) {
      engine.osnap.currentSnap = engine.osnap.findSnap(world.x, world.y);
    }
  }

  onKey(e, engine) {
    if (e.key === 'Escape') {
      this._startPoint = null;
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

    const x = Math.min(this._startPoint.x, world.x);
    const y = Math.min(this._startPoint.y, world.y);
    const w = Math.abs(world.x - this._startPoint.x);
    const h = Math.abs(world.y - this._startPoint.y);

    ctx.strokeRect(x, y, w, h);
    ctx.setLineDash([]);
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
    if (this._startPoint) {
      world = engine.constrainPoint(world.x, world.y, this._startPoint.x, this._startPoint.y);
    }
    return world;
  }
}

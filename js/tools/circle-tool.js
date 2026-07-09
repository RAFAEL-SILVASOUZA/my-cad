// ===== Circle Tool =====
class CircleTool extends Tool {
  constructor() {
    super('circle', 'Círculo');
    this.isDrawingTool = true;
    this._center = null;
  }

  activate(engine) {
    if (window.cmdLine) window.cmdLine.prompt('Especifique centro do círculo:');
  }

  onMouseDown(e, engine) {
    const world = this._getSnapPoint(e, engine);

    if (!this._center) {
      this._center = { x: world.x, y: world.y };
      if (window.cmdLine) window.cmdLine.prompt('Especifique raio do círculo:');
    } else {
      const r = MathUtil.dist(this._center.x, this._center.y, world.x, world.y);
      if (r > 0.5) {
        const obj = engine.scene.createObject('circle', {
          cx: this._center.x, cy: this._center.y,
          r: r
        });
        engine.undoRedo.push('draw-circle');
        if (window.cmdLine) window.cmdLine.output(`Círculo criado (raio: ${r.toFixed(2)}).`);
      }
      // Keep center for quick successive circles
    }
  }

  onMouseMove(e, engine) {
    const world = this._getSnapPoint(e, engine);
    engine.setMouseWorld(world.x, world.y);

    if (this._center && window.updateDeltaDisplay) {
      const r = MathUtil.dist(this._center.x, this._center.y, world.x, world.y);
      window.updateDeltaDisplay(r, 0);
    }

    if (engine.osnap && engine.osnap.enabled) {
      engine.osnap.currentSnap = engine.osnap.findSnap(world.x, world.y);
    }
  }

  onKey(e, engine) {
    if (e.key === 'Escape') {
      this._center = null;
      if (window.cmdLine) window.cmdLine.output('Comando cancelado.');
    }
    // Accept radius from command line
    if (e.key === 'Enter' && this._center && window.cmdLine) {
      const val = window.cmdLine.getLastInput();
      const r = parseFloat(val);
      if (!isNaN(r) && r > 0) {
        const obj = engine.scene.createObject('circle', {
          cx: this._center.x, cy: this._center.y,
          r: r
        });
        engine.undoRedo.push('draw-circle');
        window.cmdLine.output(`Círculo criado (raio: ${r.toFixed(2)}).`);
      }
    }
  }

  preview(ctx, engine) {
    if (!this._center) return;
    const world = engine.getMouseWorld();
    const r = MathUtil.dist(this._center.x, this._center.y, world.x, world.y);
    const ghostColor = engine.getGhostColor();

    ctx.save();
    ctx.strokeStyle = ghostColor;
    ctx.lineWidth = 1 / engine.coords.scale;
    ctx.setLineDash([6 / engine.coords.scale, 4 / engine.coords.scale]);
    ctx.beginPath();
    ctx.arc(this._center.x, this._center.y, r, 0, Math.PI * 2);
    ctx.stroke();

    // Center marker
    ctx.setLineDash([]);
    ctx.fillStyle = ghostColor;
    const size = 3 / engine.coords.scale;
    ctx.beginPath();
    ctx.arc(this._center.x, this._center.y, size, 0, Math.PI * 2);
    ctx.fill();

    // Crosshair at center
    ctx.strokeStyle = ghostColor;
    ctx.lineWidth = 0.5 / engine.coords.scale;
    ctx.beginPath();
    ctx.moveTo(this._center.x - size * 3, this._center.y);
    ctx.lineTo(this._center.x + size * 3, this._center.y);
    ctx.moveTo(this._center.x, this._center.y - size * 3);
    ctx.lineTo(this._center.x, this._center.y + size * 3);
    ctx.stroke();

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

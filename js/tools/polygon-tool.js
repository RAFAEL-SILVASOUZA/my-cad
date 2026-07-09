// ===== Polygon Tool =====
class PolygonTool extends Tool {
  constructor() {
    super('polygon', 'Polígono');
    this.isDrawingTool = true;
    this._center = null;
    this._sides = 6;
  }

  activate(engine) {
    if (window.cmdLine) {
      window.cmdLine.prompt(`Número de lados [3-${ sides}]:`);
      // Ask for number of sides
      setTimeout(() => {
        const val = prompt('Número de lados do polígono (3-100):', this._sides.toString());
        if (val) {
          const n = parseInt(val);
          if (n >= 3 && n <= 100) {
            this._sides = n;
            if (window.cmdLine) window.cmdLine.output(`Polígono de ${n} lados. Especifique centro:`);
          }
        }
      }, 100);
    }
  }

  onMouseDown(e, engine) {
    const world = this._getSnapPoint(e, engine);

    if (!this._center) {
      this._center = { x: world.x, y: world.y };
      if (window.cmdLine) window.cmdLine.prompt('Especifique raio do polígono:');
    } else {
      const r = MathUtil.dist(this._center.x, this._center.y, world.x, world.y);
      if (r > 1) {
        const points = MathUtil.polygonVertices(this._center.x, this._center.y, r, this._sides, -Math.PI / 2);
        const obj = engine.scene.createObject('polygon', {
          points: points
        });
        engine.undoRedo.push('draw-polygon');
        if (window.cmdLine) window.cmdLine.output(`Polígono de ${this._sides} lados criado.`);
      }
      this._center = null; // Reset for next polygon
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
  }

  preview(ctx, engine) {
    if (!this._center) return;
    const world = engine.getMouseWorld();
    const r = MathUtil.dist(this._center.x, this._center.y, world.x, world.y);
    const ghostColor = engine.getGhostColor();

    if (r < 1) return;

    ctx.save();
    ctx.strokeStyle = ghostColor;
    ctx.lineWidth = 1 / engine.coords.scale;
    ctx.setLineDash([6 / engine.coords.scale, 4 / engine.coords.scale]);

    const points = MathUtil.polygonVertices(this._center.x, this._center.y, r, this._sides, -Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.closePath();
    ctx.stroke();

    // Center marker
    ctx.setLineDash([]);
    ctx.fillStyle = ghostColor;
    ctx.beginPath();
    ctx.arc(this._center.x, this._center.y, 3 / engine.coords.scale, 0, Math.PI * 2);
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

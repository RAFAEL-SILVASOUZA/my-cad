// ===== Selection Tool =====
class SelectionTool extends Tool {
  constructor() {
    super('select', 'Selecionar');
    this._selecting = false;
    this._selectStart = null;
    this._selectEnd = null;
    this._dragging = false;
    this._dragStart = null;
  }

  onMouseDown(e, engine) {
    const world = engine.coords.screenToWorld(e.clientX, e.clientY);

    // Apply OSNAP
    let snapPoint = world;
    if (engine.osnap && engine.osnap.enabled) {
      const snap = engine.osnap.findSnap(world.x, world.y);
      if (snap) {
        snapPoint = { x: snap.x, y: snap.y };
        engine.osnap.currentSnap = snap;
      } else {
        engine.osnap.currentSnap = null;
      }
    }

    // Try to select an object
    const hitTol = 8 / engine.coords.scale;
    const obj = engine.scene.findAtPoint(snapPoint.x, snapPoint.y, hitTol);

    if (obj) {
      if (!e.shiftKey) engine.scene.clearSelection();
      engine.scene.select(obj);
      this._dragging = true;
      this._dragStart = { x: snapPoint.x, y: snapPoint.y };

      // Update properties panel
      if (window.updatePropertiesPanel) window.updatePropertiesPanel();
    } else {
      // Start selection rectangle
      if (!e.shiftKey) engine.scene.clearSelection();
      this._selecting = true;
      this._selectStart = { x: snapPoint.x, y: snapPoint.y };
      this._selectEnd = { x: snapPoint.x, y: snapPoint.y };
    }
  }

  onMouseMove(e, engine) {
    const world = engine.coords.screenToWorld(e.clientX, e.clientY);
    engine.setMouseWorld(world.x, world.y);

    // Update OSNAP
    if (engine.osnap && engine.osnap.enabled) {
      const snap = engine.osnap.findSnap(world.x, world.y);
      engine.osnap.currentSnap = snap;
    }

    // Drag selected objects
    if (this._dragging && this._dragStart) {
      const dx = world.x - this._dragStart.x;
      const dy = world.y - this._dragStart.y;

      for (const obj of engine.scene.selected) {
        this._moveObject(obj, dx, dy);
      }

      this._dragStart = { x: world.x, y: world.y };
    }

    // Update selection rectangle
    if (this._selecting) {
      this._selectEnd = { x: world.x, y: world.y };
    }
  }

  onMouseUp(e, engine) {
    if (this._selecting && this._selectStart && this._selectEnd) {
      const rect = {
        minX: Math.min(this._selectStart.x, this._selectEnd.x),
        minY: Math.min(this._selectStart.y, this._selectEnd.y),
        maxX: Math.max(this._selectStart.x, this._selectEnd.x),
        maxY: Math.max(this._selectStart.y, this._selectEnd.y)
      };
      engine.scene.selectInRect(rect);
      if (window.updatePropertiesPanel) window.updatePropertiesPanel();
    }

    this._selecting = false;
    this._dragging = false;
    this._selectStart = null;
    this._selectEnd = null;
    this._dragStart = null;
  }

  onKey(e, engine) {
    if (e.key === 'Delete' && engine.scene.selected.length > 0) {
      const objs = [...engine.scene.selected];
      engine.undoRedo.push('delete');
      engine.scene.removeObjects(objs);
      if (window.updatePropertiesPanel) window.updatePropertiesPanel();
      if (window.cmdLine) window.cmdLine.output(`${objs.length} objeto(s) excluído(s)`);
    }
  }

  preview(ctx, engine) {
    // Draw selection rectangle
    if (this._selecting && this._selectStart && this._selectEnd) {
      const x = Math.min(this._selectStart.x, this._selectEnd.x);
      const y = Math.min(this._selectStart.y, this._selectEnd.y);
      const w = Math.abs(this._selectEnd.x - this._selectStart.x);
      const h = Math.abs(this._selectEnd.y - this._selectStart.y);

      ctx.save();
      ctx.strokeStyle = engine.getSelectionColor();
      ctx.fillStyle = engine.getSelectionColor().replace(')', ', 0.1)').replace('rgb', 'rgba');
      ctx.lineWidth = 1 / engine.coords.scale;
      ctx.setLineDash([4 / engine.coords.scale, 3 / engine.coords.scale]);
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  _moveObject(obj, dx, dy) {
    switch (obj.type) {
      case 'line':
        obj.x1 += dx; obj.y1 += dy;
        obj.x2 += dx; obj.y2 += dy;
        break;
      case 'polyline':
      case 'polygon':
        obj.points.forEach(p => { p.x += dx; p.y += dy; });
        break;
      case 'circle':
        obj.cx += dx; obj.cy += dy;
        break;
      case 'rectangle':
        obj.x1 += dx; obj.y1 += dy;
        obj.x2 += dx; obj.y2 += dy;
        break;
      case 'arc':
        obj.cx += dx; obj.cy += dy;
        break;
      case 'dimension':
        obj.p1x += dx; obj.p1y += dy;
        obj.p2x += dx; obj.p2y += dy;
        obj.dimX1 += dx; obj.dimY1 += dy;
        obj.dimX2 += dx; obj.dimY2 += dy;
        obj.textX += dx; obj.textY += dy;
        if (obj.extX1 !== undefined) { obj.extX1 += dx; obj.extY1 += dy; }
        if (obj.extX2 !== undefined) { obj.extX2 += dx; obj.extY2 += dy; }
        break;
      case 'text':
        obj.x += dx; obj.y += dy;
        break;
    }
  }
}

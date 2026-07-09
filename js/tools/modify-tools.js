// ===== Modify Tools (Move, Rotate, Mirror, Scale, Copy) =====

// --- Move Tool ---
class MoveTool extends Tool {
  constructor() {
    super('move', 'Mover');
    this._basePoint = null;
    this._clone = false;
  }

  activate(engine) {
    if (engine.scene.selected.length === 0) {
      if (window.cmdLine) window.cmdLine.output('Nenhum objeto selecionado.');
      return;
    }
    if (window.cmdLine) window.cmdLine.prompt('Especifique ponto base:');
  }

  onMouseDown(e, engine) {
    const world = this._getSnapPoint(e, engine);
    if (!this._basePoint) {
      this._basePoint = { x: world.x, y: world.y };
      if (window.cmdLine) window.cmdLine.prompt('Especifique ponto de destino:');
    } else {
      const dx = world.x - this._basePoint.x;
      const dy = world.y - this._basePoint.y;

      engine.undoRedo.push(this._clone ? 'copy-objects' : 'move-objects');

      if (this._clone) {
        // Clone selected objects
        const originals = [...engine.scene.selected];
        const clones = [];
        for (const obj of originals) {
          const clone = { ...obj, id: engine.scene.nextId++, points: obj.points ? [...obj.points] : undefined };
          this._moveObject(clone, dx, dy);
          engine.scene.objects.push(clone);
          clones.push(clone);
        }
        engine.scene.clearSelection();
        clones.forEach(o => engine.scene.select(o));
      } else {
        for (const obj of engine.scene.selected) {
          this._moveObject(obj, dx, dy);
        }
      }

      if (window.cmdLine) window.cmdLine.output(`${engine.scene.selected.length} objeto(s) ${this._clone ? 'copiado(s)' : 'movido(s)'}.`);
      this._basePoint = null;
      if (window.updatePropertiesPanel) window.updatePropertiesPanel();
    }
  }

  onMouseMove(e, engine) {
    const world = this._getSnapPoint(e, engine);
    engine.setMouseWorld(world.x, world.y);
    if (engine.osnap && engine.osnap.enabled) {
      engine.osnap.currentSnap = engine.osnap.findSnap(world.x, world.y);
    }
  }

  preview(ctx, engine) {
    if (!this._basePoint) return;
    const world = engine.getMouseWorld();
    const dx = world.x - this._basePoint.x;
    const dy = world.y - this._basePoint.y;

    ctx.save();
    ctx.globalAlpha = 0.5;
    for (const obj of engine.scene.selected) {
      const ghostObj = { ...obj, points: obj.points ? [...obj.points] : undefined };
      this._moveObject(ghostObj, dx, dy);
      // Draw ghost
      ctx.strokeStyle = engine.getGhostColor();
      ctx.lineWidth = 1 / engine.coords.scale;
      this._drawGhost(ctx, ghostObj);
    }
    ctx.restore();
  }

  _drawGhost(ctx, obj) {
    switch (obj.type) {
      case 'line':
        ctx.beginPath(); ctx.moveTo(obj.x1, obj.y1); ctx.lineTo(obj.x2, obj.y2); ctx.stroke();
        break;
      case 'circle':
        ctx.beginPath(); ctx.arc(obj.cx, obj.cy, obj.r, 0, Math.PI * 2); ctx.stroke();
        break;
      case 'rectangle':
        const x = Math.min(obj.x1, obj.x2), y = Math.min(obj.y1, obj.y2);
        ctx.strokeRect(x, y, Math.abs(obj.x2-obj.x1), Math.abs(obj.y2-obj.y1));
        break;
    }
  }

  _moveObject(obj, dx, dy) {
    switch (obj.type) {
      case 'line': obj.x1+=dx; obj.y1+=dy; obj.x2+=dx; obj.y2+=dy; break;
      case 'polyline': case 'polygon': obj.points.forEach(p=>{p.x+=dx;p.y+=dy;}); break;
      case 'circle': obj.cx+=dx; obj.cy+=dy; break;
      case 'rectangle': obj.x1+=dx; obj.y1+=dy; obj.x2+=dx; obj.y2+=dy; break;
      case 'arc': obj.cx+=dx; obj.cy+=dy; break;
      case 'text': obj.x+=dx; obj.y+=dy; break;
    }
  }

  _getSnapPoint(e, engine) {
    let world = engine.coords.screenToWorld(e.clientX, e.clientY);
    if (engine.osnap && engine.osnap.enabled) {
      const snap = engine.osnap.findSnap(world.x, world.y);
      if (snap) world = { x: snap.x, y: snap.y };
    }
    return world;
  }
}

// --- Rotate Tool ---
class RotateTool extends Tool {
  constructor() {
    super('rotate', 'Rotacionar');
    this._center = null;
    this._startAngle = 0;
  }

  activate(engine) {
    if (engine.scene.selected.length === 0) {
      if (window.cmdLine) window.cmdLine.output('Nenhum objeto selecionado.');
      return;
    }
    if (window.cmdLine) window.cmdLine.prompt('Especifique centro de rotaçao:');
  }

  onMouseDown(e, engine) {
    const world = this._getSnapPoint(e, engine);
    if (!this._center) {
      this._center = { x: world.x, y: world.y };
      this._startAngle = MathUtil.angle(world.x, world.y, world.x, world.y);
      // Get angle from first selected object or use 0
      if (engine.scene.selected.length > 0) {
        const obj = engine.scene.selected[0];
        if (obj.type === 'line') this._startAngle = MathUtil.angle(this._center.x, this._center.y, obj.x1, obj.y1);
        else if (obj.type === 'circle') this._startAngle = MathUtil.angle(this._center.x, this._center.y, obj.cx + obj.r, obj.cy);
      }
      if (window.cmdLine) window.cmdLine.prompt('Especifique ângulo de rotaçao:');
    } else {
      const endAngle = MathUtil.angle(this._center.x, this._center.y, world.x, world.y);
      const delta = endAngle - this._startAngle;

      engine.undoRedo.push('rotate-objects');
      for (const obj of engine.scene.selected) {
        this._rotateObject(obj, this._center.x, this._center.y, delta);
      }

      if (window.cmdLine) window.cmdLine.output(`Objetos rotacionados ${MathUtil.radToDeg(delta).toFixed(1)}°.`);
      this._center = null;
    }
  }

  onMouseMove(e, engine) {
    const world = this._getSnapPoint(e, engine);
    engine.setMouseWorld(world.x, world.y);
    if (engine.osnap && engine.osnap.enabled) {
      engine.osnap.currentSnap = engine.osnap.findSnap(world.x, world.y);
    }
  }

  onKey(e, engine) {
    if (e.key === 'Escape') { this._center = null; }
  }

  _rotateObject(obj, cx, cy, angle) {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const rotatePoint = (x, y) => ({
      x: cx + (x - cx) * cos - (y - cy) * sin,
      y: cy + (x - cx) * sin + (y - cy) * cos
    });

    switch (obj.type) {
      case 'line': { const a=rotatePoint(obj.x1,obj.y1), b=rotatePoint(obj.x2,obj.y2); obj.x1=a.x;obj.y1=a.y;obj.x2=b.x;obj.y2=b.y; break; }
      case 'circle': case 'arc': { const c=rotatePoint(obj.cx,obj.cy); obj.cx=c.x;obj.cy=c.y; break; }
      case 'rectangle': { const a=rotatePoint(obj.x1,obj.y1), b=rotatePoint(obj.x2,obj.y2); obj.x1=a.x;obj.y1=a.y;obj.x2=b.x;obj.y2=b.y; break; }
      case 'polyline': case 'polygon': obj.points = obj.points.map(p => rotatePoint(p.x, p.y)); break;
      case 'text': { const t=rotatePoint(obj.x,obj.y); obj.x=t.x;obj.y=t.y; break; }
    }
  }

  _getSnapPoint(e, engine) {
    let world = engine.coords.screenToWorld(e.clientX, e.clientY);
    if (engine.osnap && engine.osnap.enabled) {
      const snap = engine.osnap.findSnap(world.x, world.y);
      if (snap) world = { x: snap.x, y: snap.y };
    }
    return world;
  }
}

// --- Mirror Tool ---
class MirrorTool extends Tool {
  constructor() {
    super('mirror', 'Espelhar');
    this._p1 = null;
  }

  activate(engine) {
    if (engine.scene.selected.length === 0) {
      if (window.cmdLine) window.cmdLine.output('Nenhum objeto selecionado.');
      return;
    }
    if (window.cmdLine) window.cmdLine.prompt('Especifique primeiro ponto do eixo de espelhamento:');
  }

  onMouseDown(e, engine) {
    const world = this._getSnapPoint(e, engine);
    if (!this._p1) {
      this._p1 = { x: world.x, y: world.y };
      if (window.cmdLine) window.cmdLine.prompt('Especifique segundo ponto do eixo:');
    } else {
      engine.undoRedo.push('mirror-objects');
      const originals = [...engine.scene.selected];
      engine.scene.clearSelection();

      for (const obj of originals) {
        const clone = { ...obj, id: engine.scene.nextId++, points: obj.points ? [...obj.points] : undefined };
        this._mirrorObject(clone, this._p1.x, this._p1.y, world.x, world.y);
        engine.scene.objects.push(clone);
        engine.scene.select(clone);
      }

      if (window.cmdLine) window.cmdLine.output('Objetos espelhados.');
      this._p1 = null;
    }
  }

  onMouseMove(e, engine) {
    const world = this._getSnapPoint(e, engine);
    engine.setMouseWorld(world.x, world.y);
    if (engine.osnap && engine.osnap.enabled) {
      engine.osnap.currentSnap = engine.osnap.findSnap(world.x, world.y);
    }
  }

  onKey(e, engine) {
    if (e.key === 'Escape') { this._p1 = null; }
  }

  preview(ctx, engine) {
    if (!this._p1) return;
    const world = engine.getMouseWorld();

    ctx.save();
    // Draw mirror axis
    ctx.strokeStyle = engine.getGhostColor();
    ctx.lineWidth = 1 / engine.coords.scale;
    ctx.setLineDash([8/engine.coords.scale, 4/engine.coords.scale]);
    ctx.beginPath();
    ctx.moveTo(this._p1.x, this._p1.y);
    ctx.lineTo(world.x, world.y);
    ctx.stroke();

    // Draw mirrored ghost
    ctx.globalAlpha = 0.4;
    for (const obj of engine.scene.selected) {
      const ghostObj = { ...obj, points: obj.points ? [...obj.points] : undefined };
      this._mirrorObject(ghostObj, this._p1.x, this._p1.y, world.x, world.y);
      ctx.strokeStyle = engine.getGhostColor();
      if (ghostObj.type === 'line') {
        ctx.beginPath(); ctx.moveTo(ghostObj.x1, ghostObj.y1); ctx.lineTo(ghostObj.x2, ghostObj.y2); ctx.stroke();
      } else if (ghostObj.type === 'circle') {
        ctx.beginPath(); ctx.arc(ghostObj.cx, ghostObj.cy, ghostObj.r, 0, Math.PI*2); ctx.stroke();
      }
    }
    ctx.restore();
  }

  _mirrorObject(obj, ax1, ay1, ax2, ay2) {
    const mirrorPoint = (x, y) => {
      const dx = ax2 - ax1, dy = ay2 - ay1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) return { x, y };
      const t = ((x - ax1) * dx + (y - ay1) * dy) / lenSq;
      const px = ax1 + t * dx, py = ay1 + t * dy;
      return { x: 2 * px - x, y: 2 * py - y };
    };

    switch (obj.type) {
      case 'line': { const a=mirrorPoint(obj.x1,obj.y1), b=mirrorPoint(obj.x2,obj.y2); obj.x1=a.x;obj.y1=a.y;obj.x2=b.x;obj.y2=b.y; break; }
      case 'circle': case 'arc': { const c=mirrorPoint(obj.cx,obj.cy); obj.cx=c.x;obj.cy=c.y; break; }
      case 'rectangle': { const a=mirrorPoint(obj.x1,obj.y1), b=mirrorPoint(obj.x2,obj.y2); obj.x1=a.x;obj.y1=a.y;obj.x2=b.x;obj.y2=b.y; break; }
      case 'polyline': case 'polygon': obj.points = obj.points.map(p => mirrorPoint(p.x, p.y)); break;
      case 'text': { const t=mirrorPoint(obj.x,obj.y); obj.x=t.x;obj.y=t.y; break; }
    }
  }

  _getSnapPoint(e, engine) {
    let world = engine.coords.screenToWorld(e.clientX, e.clientY);
    if (engine.osnap && engine.osnap.enabled) {
      const snap = engine.osnap.findSnap(world.x, world.y);
      if (snap) world = { x: snap.x, y: snap.y };
    }
    return world;
  }
}

// --- Scale Tool ---
class ScaleTool extends Tool {
  constructor() {
    super('scale', 'Escalar');
    this._center = null;
    this._refDist = 0;
  }

  activate(engine) {
    if (engine.scene.selected.length === 0) {
      if (window.cmdLine) window.cmdLine.output('Nenhum objeto selecionado.');
      return;
    }
    if (window.cmdLine) window.cmdLine.prompt('Especifique centro de escala:');
  }

  onMouseDown(e, engine) {
    const world = this._getSnapPoint(e, engine);
    if (!this._center) {
      this._center = { x: world.x, y: world.y };
      if (window.cmdLine) window.cmdLine.prompt('Especifique fator de escala (clique):');
    } else {
      const newDist = MathUtil.dist(this._center.x, this._center.y, world.x, world.y);
      if (this._refDist === 0) {
        this._refDist = newDist;
      } else {
        const factor = newDist / this._refDist;
        engine.undoRedo.push('scale-objects');
        for (const obj of engine.scene.selected) {
          this._scaleObject(obj, this._center.x, this._center.y, factor);
        }
        if (window.cmdLine) window.cmdLine.output(`Objetos escalados (${factor.toFixed(2)}x).`);
        this._center = null;
        this._refDist = 0;
      }
    }
  }

  onMouseMove(e, engine) {
    const world = this._getSnapPoint(e, engine);
    engine.setMouseWorld(world.x, world.y);
    if (engine.osnap && engine.osnap.enabled) {
      engine.osnap.currentSnap = engine.osnap.findSnap(world.x, world.y);
    }
  }

  onKey(e, engine) {
    if (e.key === 'Escape') { this._center = null; this._refDist = 0; }
  }

  _scaleObject(obj, cx, cy, factor) {
    const scalePoint = (x, y) => ({ x: cx + (x - cx) * factor, y: cy + (y - cy) * factor });
    switch (obj.type) {
      case 'line': { const a=scalePoint(obj.x1,obj.y1), b=scalePoint(obj.x2,obj.y2); obj.x1=a.x;obj.y1=a.y;obj.x2=b.x;obj.y2=b.y; break; }
      case 'circle': { const c=scalePoint(obj.cx,obj.cy); obj.cx=c.x;obj.cy=c.y; obj.r*=factor; break; }
      case 'arc': { const c=scalePoint(obj.cx,obj.cy); obj.cx=c.x;obj.cy=c.y; obj.r*=factor; break; }
      case 'rectangle': { const a=scalePoint(obj.x1,obj.y1), b=scalePoint(obj.x2,obj.y2); obj.x1=a.x;obj.y1=a.y;obj.x2=b.x;obj.y2=b.y; break; }
      case 'polyline': case 'polygon': obj.points = obj.points.map(p => scalePoint(p.x, p.y)); break;
      case 'text': { const t=scalePoint(obj.x,obj.y); obj.x=t.x;obj.y=t.y; obj.size*=factor; break; }
    }
  }

  _getSnapPoint(e, engine) {
    let world = engine.coords.screenToWorld(e.clientX, e.clientY);
    if (engine.osnap && engine.osnap.enabled) {
      const snap = engine.osnap.findSnap(world.x, world.y);
      if (snap) world = { x: snap.x, y: snap.y };
    }
    return world;
  }
}

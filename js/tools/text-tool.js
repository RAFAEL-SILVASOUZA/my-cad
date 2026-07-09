// ===== Text Tool =====
class TextTool extends Tool {
  constructor() {
    super('text', 'Texto');
    this.isDrawingTool = true;
  }

  activate(engine) {
    if (window.cmdLine) window.cmdLine.prompt('Clique para posicionar o texto:');
  }

  onMouseDown(e, engine) {
    const world = this._getSnapPoint(e, engine);

    const text = prompt('Digite o texto:');
    if (text) {
      const obj = engine.scene.createObject('text', {
        x: world.x,
        y: world.y,
        text: text,
        size: 14
      });
      engine.undoRedo.push('draw-text');
      if (window.cmdLine) window.cmdLine.output('Texto criado.');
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
    if (e.key === 'Escape') {
      if (window.cmdLine) window.cmdLine.output('Comando cancelado.');
    }
  }

  preview(ctx, engine) {
    // No preview needed for text tool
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

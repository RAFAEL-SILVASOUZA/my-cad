// ===== Tool Base Class =====
class Tool {
  constructor(name, title) {
    this.name = name;
    this.title = title || name;
    this.isDrawingTool = false;
  }

  // Called when tool is activated
  activate(engine) {}

  // Called when tool is deactivated
  deactivate(engine) {}

  // Mouse down event
  onMouseDown(e, engine) {}

  // Mouse move event
  onMouseMove(e, engine) {}

  // Mouse up event
  onMouseUp(e, engine) {}

  // Keyboard event
  onKey(e, engine) {}

  // Preview drawing (called in render loop)
  preview(ctx, engine) {}
}

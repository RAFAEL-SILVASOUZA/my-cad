// ===== Undo / Redo System =====
class UndoRedo {
  constructor(scene) {
    this.scene = scene;
    this.undoStack = [];
    this.redoStack = [];
    this.maxHistory = 200;
    this._suppress = false; // Suppress history recording during replay
  }

  // Record a snapshot of the scene state
  push(action) {
    if (this._suppress) return;
    const entry = {
      action: action,
      snapshot: {
        objects: this.scene.objects.map(o => JSON.parse(JSON.stringify(o))),
        nextId: this.scene.nextId
      }
    };
    this.undoStack.push(entry);
    if (this.undoStack.length > this.maxHistory) {
      this.undoStack.shift();
    }
    this.redoStack = []; // Clear redo stack on new action
  }

  undo() {
    if (this.undoStack.length === 0) return false;
    const entry = this.undoStack.pop();

    // Save current state for redo
    this.redoStack.push({
      action: 'undo:' + entry.action,
      snapshot: {
        objects: this.scene.objects.map(o => JSON.parse(JSON.stringify(o))),
        nextId: this.scene.nextId
      }
    });

    this._restoreSnapshot(entry.snapshot);
    return true;
  }

  redo() {
    if (this.redoStack.length === 0) return false;
    const entry = this.redoStack.pop();

    // Save current state for undo
    this.undoStack.push({
      action: 'redo:' + entry.action,
      snapshot: {
        objects: this.scene.objects.map(o => JSON.parse(JSON.stringify(o))),
        nextId: this.scene.nextId
      }
    });

    this._restoreSnapshot(entry.snapshot);
    return true;
  }

  _restoreSnapshot(snapshot) {
    this._suppress = true;
    this.scene.objects = snapshot.objects.map(o => ({ ...o }));
    this.scene.nextId = snapshot.nextId;
    this.scene.clearSelection();
    this._suppress = false;
  }

  canUndo() { return this.undoStack.length > 0; }
  canRedo() { return this.redoStack.length > 0; }

  clear() {
    this.undoStack = [];
    this.redoStack = [];
  }
}

// ===== Scene Graph =====
// Manages all drawable objects and layers
class SceneGraph {
  constructor() {
    this.objects = [];       // All CAD objects
    this.selected = [];      // Currently selected objects
    this.layers = [];        // Layer definitions
    this.activeLayer = 0;    // Active layer index
    this.nextId = 1;         // Auto-increment ID

    // Default layer
    this.addLayer('Camada 0', '#FFFFFF', true, false);
  }

  // ===== Layer Management =====
  addLayer(name, color, visible, locked) {
    const layer = {
      id: this.layers.length,
      name: name || `Camada ${this.layers.length}`,
      color: color || ColorUtil.getLayerColor(this.layers.length),
      visible: visible !== false,
      locked: locked || false
    };
    this.layers.push(layer);
    return layer;
  }

  renameLayer(id, name) {
    const layer = this.layers[id];
    if (layer) layer.name = name;
  }

  deleteLayer(id) {
    if (id === 0) return; // Can't delete layer 0
    this.layers[id].locked = false;
    this.layers[id].visible = false;
    // Move objects to layer 0
    this.objects.forEach(obj => {
      if (obj.layer === id) obj.layer = 0;
    });
    this.layers.splice(id, 1);
    // Re-index
    this.layers.forEach((l, i) => l.id = i);
    if (this.activeLayer >= this.layers.length) this.activeLayer = 0;
  }

  setActiveLayer(id) {
    if (id >= 0 && id < this.layers.length) this.activeLayer = id;
  }

  getActiveLayer() {
    return this.layers[this.activeLayer];
  }

  // ===== Object Management =====
  createObject(type, props = {}) {
    const obj = {
      id: this.nextId++,
      type: type,
      layer: this.activeLayer,
      color: null,           // null = use layer color
      lineWidth: null,       // null = use default (1)
      lineStyle: 'solid',    // solid, dashed, dotted
      visible: true,
      ...props
    };
    this.objects.push(obj);
    return obj;
  }

  removeObject(obj) {
    const idx = this.objects.indexOf(obj);
    if (idx >= 0) this.objects.splice(idx, 1);
    const sIdx = this.selected.indexOf(obj);
    if (sIdx >= 0) this.selected.splice(sIdx, 1);
  }

  removeObjects(arr) {
    arr.forEach(obj => this.removeObject(obj));
  }

  // Find object at screen position
  findAtPoint(wx, wy, tolerance = 8) {
    const screenTol = tolerance / (this ? 1 : 1); // Will be set by engine
    // Search in reverse order (top-most first)
    for (let i = this.objects.length - 1; i >= 0; i--) {
      const obj = this.objects[i];
      if (!obj.visible || !this.isObjectVisible(obj)) continue;
      if (this.hitTest(obj, wx, wy, tolerance)) return obj;
    }
    return null;
  }

  isObjectVisible(obj) {
    const layer = this.layers[obj.layer];
    return layer && layer.visible;
  }

  isObjectLocked(obj) {
    const layer = this.layers[obj.layer];
    return layer && layer.locked;
  }

  // ===== Hit Testing =====
  hitTest(obj, wx, wy, tol) {
    switch (obj.type) {
      case 'line':
        return this._hitTestLine(obj, wx, wy, tol);
      case 'polyline':
        return this._hitTestPolyline(obj, wx, wy, tol);
      case 'circle':
        return this._hitTestCircle(obj, wx, wy, tol);
      case 'rectangle':
        return this._hitTestRectangle(obj, wx, wy, tol);
      case 'arc':
        return this._hitTestArc(obj, wx, wy, tol);
      case 'polygon':
        return this._hitTestPolygon(obj, wx, wy, tol);
      case 'dimension':
        return this._hitTestDimension(obj, wx, wy, tol);
      case 'text':
        return this._hitTestText(obj, wx, wy, tol);
      default:
        return false;
    }
  }

  _hitTestLine(obj, wx, wy, tol) {
    const cp = MathUtil.closestPointOnSegment(wx, wy, obj.x1, obj.y1, obj.x2, obj.y2);
    return MathUtil.dist(wx, wy, cp.x, cp.y) <= tol;
  }

  _hitTestPolyline(obj, wx, wy, tol) {
    for (let i = 0; i < obj.points.length - 1; i++) {
      const p1 = obj.points[i], p2 = obj.points[i + 1];
      const cp = MathUtil.closestPointOnSegment(wx, wy, p1.x, p1.y, p2.x, p2.y);
      if (MathUtil.dist(wx, wy, cp.x, cp.y) <= tol) return true;
    }
    return false;
  }

  _hitTestCircle(obj, wx, wy, tol) {
    const d = MathUtil.dist(wx, wy, obj.cx, obj.cy);
    return Math.abs(d - obj.r) <= tol;
  }

  _hitTestRectangle(obj, wx, wy, tol) {
    const x1 = Math.min(obj.x1, obj.x2), x2 = Math.max(obj.x1, obj.x2);
    const y1 = Math.min(obj.y1, obj.y2), y2 = Math.max(obj.y1, obj.y2);
    // Check distance to each edge
    const edges = [
      [x1, y1, x2, y1], [x2, y1, x2, y2],
      [x2, y2, x1, y2], [x1, y2, x1, y1]
    ];
    for (const [ex1, ey1, ex2, ey2] of edges) {
      const cp = MathUtil.closestPointOnSegment(wx, wy, ex1, ey1, ex2, ey2);
      if (MathUtil.dist(wx, wy, cp.x, cp.y) <= tol) return true;
    }
    return false;
  }

  _hitTestArc(obj, wx, wy, tol) {
    const d = MathUtil.dist(wx, wy, obj.cx, obj.cy);
    if (Math.abs(d - obj.r) > tol) return false;
    // Check if angle is within arc range
    let a = MathUtil.angle(obj.cx, obj.cy, wx, wy);
    let start = obj.startAngle, end = obj.endAngle;
    // Normalize
    while (a < 0) a += 2 * Math.PI;
    while (start < 0) start += 2 * Math.PI;
    while (end < 0) end += 2 * Math.PI;
    if (start <= end) return a >= start && a <= end;
    return a >= start || a <= end;
  }

  _hitTestPolygon(obj, wx, wy, tol) {
    for (let i = 0; i < obj.points.length; i++) {
      const p1 = obj.points[i];
      const p2 = obj.points[(i + 1) % obj.points.length];
      const cp = MathUtil.closestPointOnSegment(wx, wy, p1.x, p1.y, p2.x, p2.y);
      if (MathUtil.dist(wx, wy, cp.x, cp.y) <= tol) return true;
    }
    return false;
  }

  _hitTestDimension(obj, wx, wy, tol) {
    // Hit test the dimension line itself
    const cp = MathUtil.closestPointOnSegment(wx, wy, obj.dimX1, obj.dimY1, obj.dimX2, obj.dimY2);
    return MathUtil.dist(wx, wy, cp.x, cp.y) <= tol;
  }

  _hitTestText(obj, wx, wy, tol) {
    // Approximate text bounding box
    const w = obj.text.length * obj.size * 0.6;
    const h = obj.size;
    return wx >= obj.x - tol && wx <= obj.x + w + tol &&
           wy >= obj.y - h - tol && wy <= obj.y + tol;
  }

  // ===== Bounds =====
  getBounds() {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const obj of this.objects) {
      if (!this.isObjectVisible(obj)) continue;
      const b = this.getObjectBounds(obj);
      if (b) {
        if (b.minX < minX) minX = b.minX;
        if (b.minY < minY) minY = b.minY;
        if (b.maxX > maxX) maxX = b.maxX;
        if (b.maxY > maxY) maxY = b.maxY;
      }
    }
    if (minX === Infinity) return null;
    return { minX, minY, maxX, maxY };
  }

  getObjectBounds(obj) {
    switch (obj.type) {
      case 'line':
        return {
          minX: Math.min(obj.x1, obj.x2), minY: Math.min(obj.y1, obj.y2),
          maxX: Math.max(obj.x1, obj.x2), maxY: Math.max(obj.y1, obj.y2)
        };
      case 'circle':
        return {
          minX: obj.cx - obj.r, minY: obj.cy - obj.r,
          maxX: obj.cx + obj.r, maxY: obj.cy + obj.r
        };
      case 'rectangle':
        return {
          minX: Math.min(obj.x1, obj.x2), minY: Math.min(obj.y1, obj.y2),
          maxX: Math.max(obj.x1, obj.x2), maxY: Math.max(obj.y1, obj.y2)
        };
      case 'polyline':
      case 'polygon': {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        obj.points.forEach(p => {
          if (p.x < minX) minX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.x > maxX) maxX = p.x;
          if (p.y > maxY) maxY = p.y;
        });
        return { minX, minY, maxX, maxY };
      }
      case 'arc':
        return MathUtil.arcBounds(obj.cx, obj.cy, obj.r, obj.startAngle, obj.endAngle);
      case 'dimension':
        return {
          minX: Math.min(obj.dimX1, obj.dimX2, obj.textX),
          minY: Math.min(obj.dimY1, obj.dimY2, obj.textY),
          maxX: Math.max(obj.dimX1, obj.dimX2, obj.textX),
          maxY: Math.max(obj.dimY1, obj.dimY2, obj.textY)
        };
      case 'text':
        return {
          minX: obj.x, minY: obj.y - obj.size,
          maxX: obj.x + obj.text.length * obj.size * 0.6, maxY: obj.y
        };
      default:
        return null;
    }
  }

  // ===== Selection =====
  select(obj) {
    if (!this.selected.includes(obj)) this.selected.push(obj);
  }

  deselect(obj) {
    const idx = this.selected.indexOf(obj);
    if (idx >= 0) this.selected.splice(idx, 1);
  }

  clearSelection() {
    this.selected = [];
  }

  selectAll() {
    this.selected = this.objects.filter(o => this.isObjectVisible(o));
  }

  // Selection rectangle hit test
  selectInRect(rect) {
    this.clearSelection();
    for (const obj of this.objects) {
      if (!this.isObjectVisible(obj)) continue;
      const b = this.getObjectBounds(obj);
      if (!b) continue;
      if (b.maxX >= rect.minX && b.minX <= rect.maxX &&
          b.maxY >= rect.minY && b.minY <= rect.maxY) {
        this.select(obj);
      }
    }
  }

  // ===== Serialization =====
  serialize() {
    return {
      objects: this.objects.map(o => ({ ...o, points: o.points ? [...o.points] : undefined })),
      layers: this.layers.map(l => ({ ...l })),
      activeLayer: this.activeLayer,
      nextId: this.nextId
    };
  }

  deserialize(data) {
    this.objects = [];
    this.selected = [];
    this.layers = [];
    this.nextId = data.nextId || 1;
    this.activeLayer = data.activeLayer || 0;

    if (data.layers) {
      this.layers = data.layers.map(l => ({ ...l }));
    }
    if (this.layers.length === 0) {
      this.addLayer('Camada 0', '#FFFFFF', true, false);
    }

    if (data.objects) {
      this.objects = data.objects.map(o => ({ ...o }));
    }

    // Update max ID
    let maxId = 0;
    this.objects.forEach(o => { if (o.id > maxId) maxId = o.id; });
    this.nextId = maxId + 1;
  }

  clone() {
    const data = this.serialize();
    const scene = new SceneGraph();
    scene.deserialize(data);
    return scene;
  }
}

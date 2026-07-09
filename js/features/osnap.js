// ===== Object Snap (OSNAP) Feature =====
class OSNAP {
  constructor(scene, coords) {
    this.scene = scene;
    this.coords = coords;
    this.enabled = true;
    this.tolerance = 12; // Screen pixels

    // Enabled snap types
    this.types = {
      endpoint: true,
      midpoint: true,
      center: true,
      intersection: true,
      perpendicular: true,
      parallel: false,
      grid: false
    };

    this.currentSnap = null; // { x, y, type, indicator }
  }

  // Find snap point near world coordinates
  findSnap(wx, wy) {
    if (!this.enabled) return null;

    let bestSnap = null;
    let bestDist = Infinity;

    for (const obj of this.scene.objects) {
      if (!this.scene.isObjectVisible(obj)) continue;

      switch (obj.type) {
        case 'line':
          this._checkLineSnaps(obj, wx, wy, (snap) => {
            const d = MathUtil.dist(wx, wy, snap.x, snap.y);
            if (d < bestDist) { bestDist = d; bestSnap = snap; }
          });
          break;
        case 'polyline':
        case 'polygon':
          for (let i = 0; i < obj.points.length - (obj.type === 'polygon' || obj.closed ? 1 : 0); i++) {
            const p1 = obj.points[i], p2 = obj.points[(i + 1) % obj.points.length];
            const fakeLine = { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y };
            this._checkLineSnaps(fakeLine, wx, wy, (snap) => {
              const d = MathUtil.dist(wx, wy, snap.x, snap.y);
              if (d < bestDist) { bestDist = d; bestSnap = snap; }
            });
          }
          break;
        case 'circle':
          this._checkCircleSnaps(obj, wx, wy, (snap) => {
            const d = MathUtil.dist(wx, wy, snap.x, snap.y);
            if (d < bestDist) { bestDist = d; bestSnap = snap; }
          });
          break;
        case 'arc':
          this._checkArcSnaps(obj, wx, wy, (snap) => {
            const d = MathUtil.dist(wx, wy, snap.x, snap.y);
            if (d < bestDist) { bestDist = d; bestSnap = snap; }
          });
          break;
        case 'rectangle': {
          const x1 = Math.min(obj.x1, obj.x2), y1 = Math.min(obj.y1, obj.y2);
          const x2 = Math.max(obj.x1, obj.x2), y2 = Math.max(obj.y1, obj.y2);
          [[x1,y1,x2,y1],[x2,y1,x2,y2],[x2,y2,x1,y2],[x1,y2,x1,y1]].forEach(([lx1,ly1,lx2,ly2]) => {
            this._checkLineSnaps({ x1: lx1, y1: ly1, x2: lx2, y2: ly2 }, wx, wy, (snap) => {
              const d = MathUtil.dist(wx, wy, snap.x, snap.y);
              if (d < bestDist) { bestDist = d; bestSnap = snap; }
            });
          });
          break;
        }
      }
    }

    // Check intersection between objects near cursor
    if (this.types.intersection) {
      const intSnap = this._checkIntersections(wx, wy);
      if (intSnap) {
        const d = MathUtil.dist(wx, wy, intSnap.x, intSnap.y);
        if (d < bestDist) { bestDist = d; bestSnap = intSnap; }
      }
    }

    // Screen-space tolerance check
    const screenDist = bestDist * this.coords.scale;
    if (screenDist > this.tolerance) return null;

    return bestSnap;
  }

  _checkLineSnaps(line, wx, wy, callback) {
    const tol = this.tolerance / this.coords.scale;

    // Endpoint
    if (this.types.endpoint) {
      [
        { x: line.x1, y: line.y1 },
        { x: line.x2, y: line.y2 }
      ].forEach(p => {
        if (MathUtil.dist(wx, wy, p.x, p.y) < tol * 3) {
          callback({ x: p.x, y: p.y, type: 'endpoint' });
        }
      });
    }

    // Midpoint
    if (this.types.midpoint) {
      const mid = MathUtil.midpoint(line.x1, line.y1, line.x2, line.y2);
      if (MathUtil.dist(wx, wy, mid.x, mid.y) < tol * 3) {
        callback({ x: mid.x, y: mid.y, type: 'midpoint' });
      }
    }

    // Perpendicular
    if (this.types.perpendicular) {
      const proj = MathUtil.closestPointOnSegment(wx, wy, line.x1, line.y1, line.x2, line.y2);
      const d = MathUtil.dist(wx, wy, proj.x, proj.y);
      if (d < tol * 3 && d > 0.5) { // Not too close to the point itself
        callback({ x: proj.x, y: proj.y, type: 'perpendicular' });
      }
    }
  }

  _checkCircleSnaps(circle, wx, wy, callback) {
    const tol = this.tolerance / this.coords.scale;

    // Center
    if (this.types.center && MathUtil.dist(wx, wy, circle.cx, circle.cy) < tol * 3) {
      callback({ x: circle.cx, y: circle.cy, type: 'center' });
    }

    // Endpoints at cardinal points
    if (this.types.endpoint) {
      [
        { x: circle.cx + circle.r, y: circle.cy },
        { x: circle.cx - circle.r, y: circle.cy },
        { x: circle.cx, y: circle.cy + circle.r },
        { x: circle.cx, y: circle.cy - circle.r }
      ].forEach(p => {
        if (MathUtil.dist(wx, wy, p.x, p.y) < tol * 3) {
          callback({ x: p.x, y: p.y, type: 'endpoint' });
        }
      });
    }
  }

  _checkArcSnaps(arc, wx, wy, callback) {
    const tol = this.tolerance / this.coords.scale;

    // Center
    if (this.types.center && MathUtil.dist(wx, wy, arc.cx, arc.cy) < tol * 3) {
      callback({ x: arc.cx, y: arc.cy, type: 'center' });
    }

    // Start and end points
    if (this.types.endpoint) {
      const sp = { x: arc.cx + arc.r * Math.cos(arc.startAngle), y: arc.cy + arc.r * Math.sin(arc.startAngle) };
      const ep = { x: arc.cx + arc.r * Math.cos(arc.endAngle), y: arc.cy + arc.r * Math.sin(arc.endAngle) };
      [sp, ep].forEach(p => {
        if (MathUtil.dist(wx, wy, p.x, p.y) < tol * 3) {
          callback({ x: p.x, y: p.y, type: 'endpoint' });
        }
      });
    }
  }

  _checkIntersections(wx, wy) {
    const tol = this.tolerance / this.coords.scale * 2;
    const lines = [];

    // Collect all line segments from scene
    for (const obj of this.scene.objects) {
      if (!this.scene.isObjectVisible(obj)) continue;
      switch (obj.type) {
        case 'line':
          lines.push({ x1: obj.x1, y1: obj.y1, x2: obj.x2, y2: obj.y2 });
          break;
        case 'polyline':
        case 'polygon':
          for (let i = 0; i < obj.points.length - (obj.type === 'polygon' || obj.closed ? 1 : 0); i++) {
            const p1 = obj.points[i], p2 = obj.points[(i + 1) % obj.points.length];
            lines.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y });
          }
          break;
        case 'rectangle': {
          const x1 = Math.min(obj.x1, obj.x2), y1 = Math.min(obj.y1, obj.y2);
          const x2 = Math.max(obj.x1, obj.x2), y2 = Math.max(obj.y1, obj.y2);
          lines.push({ x1, y1, x2: x2, y2: y1 });
          lines.push({ x1: x2, y1, x2, y2 });
          lines.push({ x1: x2, y1: y2, x2: x1, y2 });
          lines.push({ x1, y1: y2, x2, y2 });
          break;
        }
      }
    }

    // Check all pairs for intersection near cursor
    for (let i = 0; i < lines.length; i++) {
      for (let j = i + 1; j < lines.length; j++) {
        const a = lines[i], b = lines[j];
        const pt = MathUtil.lineIntersection(a.x1, a.y1, a.x2, a.y2, b.x1, b.y1, b.x2, b.y2);
        if (pt && MathUtil.dist(wx, wy, pt.x, pt.y) < tol) {
          return { x: pt.x, y: pt.y, type: 'intersection' };
        }
      }
    }
    return null;
  }

  // Draw snap indicator on canvas
  drawIndicator(ctx, snap) {
    if (!snap) return;
    const size = 8 / this.coords.scale;

    ctx.save();
    ctx.lineWidth = 1.5 / this.coords.scale;

    switch (snap.type) {
      case 'endpoint':
        // Green square
        ctx.strokeStyle = '#00FF00';
        ctx.fillStyle = '#00FF00';
        ctx.beginPath();
        ctx.moveTo(snap.x - size, snap.y - size);
        ctx.lineTo(snap.x + size, snap.y - size);
        ctx.lineTo(snap.x + size, snap.y + size);
        ctx.lineTo(snap.x - size, snap.y + size);
        ctx.closePath();
        ctx.stroke();
        break;

      case 'midpoint':
        // Green triangle
        ctx.strokeStyle = '#00FF00';
        ctx.fillStyle = '#00FF00';
        ctx.beginPath();
        ctx.moveTo(snap.x, snap.y - size);
        ctx.lineTo(snap.x + size, snap.y + size);
        ctx.lineTo(snap.x - size, snap.y + size);
        ctx.closePath();
        ctx.fill();
        break;

      case 'center':
        // Blue circle
        ctx.strokeStyle = '#0088FF';
        ctx.beginPath();
        ctx.arc(snap.x, snap.y, size, 0, Math.PI * 2);
        ctx.stroke();
        break;

      case 'intersection':
        // Cyan cross
        ctx.strokeStyle = '#00FFFF';
        ctx.beginPath();
        ctx.moveTo(snap.x - size, snap.y - size);
        ctx.lineTo(snap.x + size, snap.y + size);
        ctx.moveTo(snap.x + size, snap.y - size);
        ctx.lineTo(snap.x - size, snap.y + size);
        ctx.stroke();
        break;

      case 'perpendicular':
        // Blue square
        ctx.strokeStyle = '#0088FF';
        ctx.fillStyle = '#0088FF';
        ctx.fillRect(snap.x - size * 0.7, snap.y - size * 0.7, size * 1.4, size * 1.4);
        break;
    }

    ctx.restore();
  }

  toggle() {
    this.enabled = !this.enabled;
    if (!this.enabled) this.currentSnap = null;
    return this.enabled;
  }
}

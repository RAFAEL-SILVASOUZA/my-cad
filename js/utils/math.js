// ===== Math Utilities =====
const MathUtil = {
  // Distance between two points
  dist(x1, y1, x2, y2) {
    return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
  },

  // Angle from p1 to p2 in radians
  angle(x1, y1, x2, y2) {
    return Math.atan2(y2 - y1, x2 - x1);
  },

  // Degrees to radians
  degToRad(deg) {
    return deg * Math.PI / 180;
  },

  // Radians to degrees
  radToDeg(rad) {
    return rad * 180 / Math.PI;
  },

  // Normalize angle to [-PI, PI]
  normalizeAngle(rad) {
    while (rad > Math.PI) rad -= 2 * Math.PI;
    while (rad < -Math.PI) rad += 2 * Math.PI;
    return rad;
  },

  // Point-line distance: distance from point (px,py) to line through (x1,y1)-(x2,y2)
  pointToLineDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len === 0) return this.dist(px, py, x1, y1);
    return Math.abs(dy * px - dx * py + x2 * y1 - y2 * x1) / len;
  },

  // Closest point on segment (x1,y1)-(x2,y2) to point (px,py)
  closestPointOnSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return { x: x1, y: y1 };
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return { x: x1 + t * dx, y: y1 + t * dy };
  },

  // Line-line intersection (infinite lines)
  lineIntersection(x1, y1, x2, y2, x3, y3, x4, y4) {
    const d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (Math.abs(d) < 1e-10) return null; // Parallel
    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / d;
    return {
      x: x1 + t * (x2 - x1),
      y: y1 + t * (y2 - y1)
    };
  },

  // Segment-segment intersection
  segmentIntersection(x1, y1, x2, y2, x3, y3, x4, y4) {
    const d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (Math.abs(d) < 1e-10) return null;
    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / d;
    const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / d;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
      return {
        x: x1 + t * (x2 - x1),
        y: y1 + t * (y2 - y1)
      };
    }
    return null;
  },

  // Project point onto line (infinite)
  projectPointOnLine(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const t = ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy);
    return { x: x1 + t * dx, y: y1 + t * dy };
  },

  // Perpendicular projection of point onto segment
  perpendicularPoint(px, py, x1, y1, x2, y2) {
    const proj = this.projectPointOnLine(px, py, x1, y1, x2, y2);
    const closest = this.closestPointOnSegment(px, py, x1, y1, x2, y2);
    // Only return if projection falls on segment
    if (proj === closest || this.dist(proj.x, proj.y, closest.x, closest.y) < 0.01) {
      return proj;
    }
    return null;
  },

  // Midpoint
  midpoint(x1, y1, x2, y2) {
    return { x: (x1 + x2) / 2, y: (y1 + y2) / 2 };
  },

  // Check if point is inside rectangle
  pointInRect(px, py, rx, ry, rw, rh) {
    return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
  },

  // Check if point is inside circle
  pointInCircle(px, py, cx, cy, r) {
    return this.dist(px, py, cx, cy) <= r;
  },

  // Snap to angle (for ortho/constrained drawing)
  snapToAngle(angle, snapDeg = 45) {
    const snapped = Math.round(angle / this.degToRad(snapDeg)) * this.degToRad(snapDeg);
    return snapped;
  },

  // Constrain point to ortho directions from base
  constrainOrtho(px, py, bx, by) {
    const dx = px - bx, dy = py - by;
    if (Math.abs(dx) > Math.abs(dy)) {
      return { x: bx + dx, y: by };
    }
    return { x: bx, y: by + dy };
  },

  // Constrain point to snap angles from base
  constrainSnapAngle(px, py, bx, by, snapDeg = 45) {
    const angle = this.angle(bx, by, px, py);
    const snapped = this.snapToAngle(angle, snapDeg);
    const dist = this.dist(bx, by, px, py);
    return {
      x: bx + Math.cos(snapped) * dist,
      y: by + Math.sin(snapped) * dist
    };
  },

  // Format number to specified decimal places
  fmt(val, decimals = 2) {
    return parseFloat(val.toFixed(decimals));
  },

  // Lerp
  lerp(a, b, t) {
    return a + (b - a) * t;
  },

  // Generate polygon vertices
  polygonVertices(cx, cy, radius, sides, rotation = 0) {
    const verts = [];
    for (let i = 0; i < sides; i++) {
      const a = rotation + (i * 2 * Math.PI) / sides;
      verts.push({ x: cx + radius * Math.cos(a), y: cy + radius * Math.sin(a) });
    }
    return verts;
  },

  // Arc bounding box
  arcBounds(cx, cy, r, startAngle, endAngle) {
    let angles = [startAngle, endAngle];
    // Check if cardinal points are within the arc
    const normalizedEnd = ((endAngle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const normalizedStart = ((startAngle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2].forEach(a => {
      if (normalizedStart <= normalizedEnd) {
        if (a >= normalizedStart && a <= normalizedEnd) angles.push(a);
      } else {
        if (a >= normalizedStart || a <= normalizedEnd) angles.push(a);
      }
    });
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    angles.forEach(a => {
      const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    });
    return { minX, minY, maxX, maxY };
  }
};

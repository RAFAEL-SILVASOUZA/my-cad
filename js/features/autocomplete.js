// ===== Autocomplete / Ghost Lines Feature =====
class Autocomplete {
  constructor(scene, coords) {
    this.scene = scene;
    this.coords = coords;
    this.tolerance = 15; // Screen pixels for close detection
    this._closeIndicator = null; // Show when near starting point of polyline
  }

  // Check if cursor is near the start point of current drawing (for closing shapes)
  checkClose(startPoint, currentWorld) {
    if (!startPoint) return false;
    const d = MathUtil.dist(startPoint.x, startPoint.y, currentWorld.x, currentWorld.y);
    const screenDist = d * this.coords.scale;
    return screenDist < this.tolerance;
  }

  // Find projected guide lines from nearby objects
  findGuides(wx, wy, basePoint) {
    if (!basePoint) return [];

    const guides = [];
    const tol = this.tolerance / this.coords.scale * 2;

    for (const obj of this.scene.objects) {
      if (!this.scene.isObjectVisible(obj)) continue;

      // For lines, check horizontal/vertical projections from endpoints
      if (obj.type === 'line') {
        [
          { x: obj.x1, y: obj.y1 },
          { x: obj.x2, y: obj.y2 }
        ].forEach(ep => {
          // Horizontal guide
          if (Math.abs(wy - ep.y) < tol && Math.abs(wx - basePoint.x) > 0.1) {
            guides.push({ from: basePoint, to: { x: wx, y: ep.y }, type: 'horizontal' });
          }
          // Vertical guide
          if (Math.abs(wx - ep.x) < tol && Math.abs(wy - basePoint.y) > 0.1) {
            guides.push({ from: basePoint, to: { x: ep.x, y: wy }, type: 'vertical' });
          }
        });
      }

      // Similar for polyline points
      if (obj.type === 'polyline' || obj.type === 'polygon') {
        for (const p of obj.points) {
          if (Math.abs(wy - p.y) < tol && Math.abs(wx - basePoint.x) > 0.1) {
            guides.push({ from: basePoint, to: { x: wx, y: p.y }, type: 'horizontal' });
          }
          if (Math.abs(wx - p.x) < tol && Math.abs(wy - basePoint.y) > 0.1) {
            guides.push({ from: basePoint, to: { x: p.x, y: wy }, type: 'vertical' });
          }
        }
      }

      // Circle center projection
      if (obj.type === 'circle') {
        if (Math.abs(wy - obj.cy) < tol) {
          guides.push({ from: basePoint, to: { x: wx, y: obj.cy }, type: 'horizontal' });
        }
        if (Math.abs(wx - obj.cx) < tol) {
          guides.push({ from: basePoint, to: { x: obj.cx, y: wy }, type: 'vertical' });
        }
      }
    }

    return guides.slice(0, 4); // Limit to 4 guides max
  }

  // Draw preview elements on canvas
  drawPreview(ctx, engine) {
    const ghostColor = engine.getGhostColor();

    // Draw close indicator
    if (this._closeIndicator) {
      const ci = this._closeIndicator;
      const size = 6 / this.coords.scale;
      ctx.save();
      ctx.strokeStyle = '#00FF00';
      ctx.fillStyle = 'rgba(0, 255, 0, 0.2)';
      ctx.lineWidth = 2 / this.coords.scale;
      ctx.beginPath();
      ctx.arc(ci.x, ci.y, size * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Checkmark
      ctx.beginPath();
      ctx.moveTo(ci.x - size, ci.y);
      ctx.lineTo(ci.x - size * 0.3, ci.y + size);
      ctx.lineTo(ci.x + size, ci.y - size);
      ctx.stroke();
      ctx.restore();
    }

    // Draw guide lines
    if (this._guides) {
      ctx.save();
      ctx.strokeStyle = ghostColor;
      ctx.lineWidth = 1 / this.coords.scale;
      ctx.setLineDash([6 / this.coords.scale, 4 / this.coords.scale]);
      for (const g of this._guides) {
        ctx.beginPath();
        ctx.moveTo(g.from.x, g.from.y);
        ctx.lineTo(g.to.x, g.to.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  // Set close indicator position
  setCloseIndicator(x, y) {
    this._closeIndicator = x !== null ? { x, y } : null;
  }

  setGuides(guides) {
    this._guides = guides;
  }

  clear() {
    this._closeIndicator = null;
    this._guides = null;
  }
}

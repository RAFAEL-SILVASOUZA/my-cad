// ===== Dimensioning Feature =====
class Dimensioning {
  constructor(scene, coords) {
    this.scene = scene;
    this.coords = coords;
    this.unit = 'mm';       // mm, cm, m, inches
    this.unitMultiplier = 1;
    this.dimOffset = 30;    // Offset from object for dimension line
    this.fontSize = 12;     // Font size in world units
    this.scale = 1;         // Dimension scale factor
  }

  setUnit(unit) {
    this.unit = unit;
    switch (unit) {
      case 'mm': this.unitMultiplier = 1; break;
      case 'cm': this.unitMultiplier = 10; break;
      case 'm': this.unitMultiplier = 1000; break;
      case 'inches': this.unitMultiplier = 25.4; break;
    }
  }

  // Create horizontal dimension
  createHorizontalDim(p1, p2, offset) {
    const off = offset || this.dimOffset;
    const dimY = Math.min(p1.y, p2.y) - off;
    const textY = dimY;

    const distance = Math.abs(p2.x - p1.x) / this.unitMultiplier;
    const label = distance.toFixed(2) + ' ' + this.unit;

    return this.scene.createObject('dimension', {
      type: 'dimension',
      dimType: 'horizontal',
      p1x: p1.x, p1y: p1.y,
      p2x: p2.x, p2y: p2.y,
      dimX1: p1.x, dimY1: dimY,
      dimX2: p2.x, dimY2: dimY,
      extX1: p1.x, extY1: dimY,
      extY2: dimY, extX2: p2.x,
      textX: (p1.x + p2.x) / 2,
      textY: textY,
      label: label,
      fontSize: this.fontSize
    });
  }

  // Create vertical dimension
  createVerticalDim(p1, p2, offset) {
    const off = offset || this.dimOffset;
    const dimX = Math.max(p1.x, p2.x) + off;

    const distance = Math.abs(p2.y - p1.y) / this.unitMultiplier;
    const label = distance.toFixed(2) + ' ' + this.unit;

    return this.scene.createObject('dimension', {
      type: 'dimension',
      dimType: 'vertical',
      p1x: p1.x, p1y: p1.y,
      p2x: p2.x, p2y: p2.y,
      dimX1: dimX, dimY1: p1.y,
      dimX2: dimX, dimY2: p2.y,
      extX1: dimX, extY1: p1.y,
      extX2: dimX, extY2: p2.y,
      textX: dimX,
      textY: (p1.y + p2.y) / 2,
      label: label,
      fontSize: this.fontSize
    });
  }

  // Create aligned dimension (along the angle of the line)
  createAlignedDim(p1, p2, offset) {
    const off = offset || this.dimOffset;
    const angle = MathUtil.angle(p1.x, p1.y, p2.x, p2.y);
    const perpAngle = angle + Math.PI / 2;
    const signedOff = off > 0 ? off : -off;

    // Determine which side to place the dimension (above the line)
    const dimOffsetX = Math.cos(perpAngle) * signedOff;
    const dimOffsetY = Math.sin(perpAngle) * signedOff;

    const dimX1 = p1.x + dimOffsetX;
    const dimY1 = p1.y + dimOffsetY;
    const dimX2 = p2.x + dimOffsetX;
    const dimY2 = p2.y + dimOffsetY;

    const distance = MathUtil.dist(p1.x, p1.y, p2.x, p2.y) / this.unitMultiplier;
    const label = distance.toFixed(2) + ' ' + this.unit;

    return this.scene.createObject('dimension', {
      type: 'dimension',
      dimType: 'aligned',
      p1x: p1.x, p1y: p1.y,
      p2x: p2.x, p2y: p2.y,
      dimX1, dimY1,
      dimX2, dimY2,
      extX1: dimX1, extY1: dimY1,
      extX2: dimX2, extY2: dimY2,
      textX: (dimX1 + dimX2) / 2,
      textY: (dimY1 + dimY2) / 2,
      label: label,
      fontSize: this.fontSize
    });
  }

  // Create angular dimension
  createAngularDim(p1, vertex, p2) {
    const r = Math.max(
      MathUtil.dist(vertex.x, vertex.y, p1.x, p1.y),
      MathUtil.dist(vertex.x, vertex.y, p2.x, p2.y)
    ) + this.dimOffset;

    const a1 = MathUtil.angle(vertex.x, vertex.y, p1.x, p1.y);
    const a2 = MathUtil.angle(vertex.x, vertex.y, p2.x, p2.y);

    let angleDeg = MathUtil.radToDeg(a2 - a1);
    if (angleDeg < 0) angleDeg += 360;
    const label = angleDeg.toFixed(2) + '°';

    const dimX1 = vertex.x + r * Math.cos(a1);
    const dimY1 = vertex.y + r * Math.sin(a1);
    const dimX2 = vertex.x + r * Math.cos(a2);
    const dimY2 = vertex.y + r * Math.sin(a2);

    const midAngle = (a1 + a2) / 2;
    // Handle angle wrapping
    const textR = r + 10;

    return this.scene.createObject('dimension', {
      type: 'dimension',
      dimType: 'angular',
      p1x: p1.x, p1y: p1.y,
      p2x: p2.x, p2y: p2.y,
      vertexX: vertex.x, vertexY: vertex.y,
      dimX1, dimY1,
      dimX2, dimY2,
      extX1: dimX1, extY1: dimY1,
      extX2: dimX2, extY2: dimY2,
      textX: vertex.x + textR * Math.cos(midAngle),
      textY: vertex.y + textR * Math.sin(midAngle),
      label: label,
      fontSize: this.fontSize,
      isArc: true // Dimension line is an arc for angular dims
    });
  }

  // Edit dimension text
  editDimension(obj, newLabel) {
    obj.label = newLabel;
  }

  // Recalculate dimension value based on current geometry
  recalculate(obj) {
    let distance;
    switch (obj.dimType) {
      case 'horizontal':
        distance = Math.abs(obj.p2x - obj.p1x) / this.unitMultiplier;
        obj.label = distance.toFixed(2) + ' ' + this.unit;
        break;
      case 'vertical':
        distance = Math.abs(obj.p2y - obj.p1y) / this.unitMultiplier;
        obj.label = distance.toFixed(2) + ' ' + this.unit;
        break;
      case 'aligned':
        distance = MathUtil.dist(obj.p1x, obj.p1y, obj.p2x, obj.p2y) / this.unitMultiplier;
        obj.label = distance.toFixed(2) + ' ' + this.unit;
        break;
      case 'angular': {
        const a1 = MathUtil.angle(obj.vertexX, obj.vertexY, obj.p1x, obj.p1y);
        const a2 = MathUtil.angle(obj.vertexX, obj.vertexY, obj.p2x, obj.p2y);
        let angleDeg = MathUtil.radToDeg(a2 - a1);
        if (angleDeg < 0) angleDeg += 360;
        obj.label = angleDeg.toFixed(2) + '°';
        break;
      }
    }
  }
}

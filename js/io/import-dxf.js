// ===== Import DXF (Basic) =====
class ImportDXF {
  constructor(scene) {
    this.scene = scene;
  }

  import(dxfContent) {
    try {
      const entities = this._parseEntities(dxfContent);
      let count = 0;

      for (const ent of entities) {
        switch (ent.type) {
          case 'LINE': {
            this.scene.createObject('line', {
              x1: ent.x1 || 0, y1: ent.y1 || 0,
              x2: ent.x2 || 0, y2: ent.y2 || 0,
              color: ent.color ? this._dxfColorToHex(ent.color) : null
            });
            count++;
            break;
          }
          case 'CIRCLE': {
            this.scene.createObject('circle', {
              cx: ent.cx || 0, cy: ent.cy || 0,
              r: ent.r || 1,
              color: ent.color ? this._dxfColorToHex(ent.color) : null
            });
            count++;
            break;
          }
          case 'ARC': {
            this.scene.createObject('arc', {
              cx: ent.cx || 0, cy: ent.cy || 0,
              r: ent.r || 1,
              startAngle: MathUtil.degToRad(ent.startAngle || 0),
              endAngle: MathUtil.degToRad(ent.endAngle || 90),
              counterclockwise: false,
              color: ent.color ? this._dxfColorToHex(ent.color) : null
            });
            count++;
            break;
          }
          case 'LWPOLYLINE':
          case 'POLYLINE': {
            const points = ent.points || [];
            if (points.length >= 2) {
              this.scene.createObject('polyline', {
                points: points,
                closed: ent.closed || false,
                color: ent.color ? this._dxfColorToHex(ent.color) : null
              });
              count++;
            }
            break;
          }
          case 'TEXT':
          case 'MTEXT': {
            this.scene.createObject('text', {
              x: ent.x || 0, y: ent.y || 0,
              text: ent.text || '',
              size: ent.height || 14,
              color: ent.color ? this._dxfColorToHex(ent.color) : null
            });
            count++;
            break;
          }
        }
      }

      if (window.cmdLine) window.cmdLine.output(`${count} entidade(s) importada(s) do DXF.`);
      if (window.cadApp?.undoRedo) window.cadApp.undoRedo.push('import-dxf');
    } catch (err) {
      console.error('DXF import error:', err);
      if (window.cmdLine) window.cmdLine.output(`Erro ao importar DXF: ${err.message}`);
    }
  }

  _parseEntities(content) {
    const entities = [];
    const lines = content.split(/\r?\n/);
    let i = 0;

    while (i < lines.length) {
      // Look for ENTITIES section
      if (lines[i].trim() === '0' && lines[i+1]?.trim() === 'SECTION' && lines[i+2]?.trim() === '2' && lines[i+3]?.trim() === 'ENTITIES') {
        i += 4;
        while (i < lines.length) {
          if (lines[i].trim() === '0' && lines[i+1]?.trim() === 'ENDSEC') {
            i += 2;
            break;
          }

          const entityType = lines[i]?.trim();
          if (['LINE', 'CIRCLE', 'ARC', 'LWPOLYLINE', 'POLYLINE', 'TEXT', 'MTEXT'].includes(entityType)) {
            const entity = this._parseEntity(lines, i, entityType);
            if (entity) {
              entities.push(entity);
              i = entity._endIndex;
            } else {
              i++;
            }
          } else {
            i++;
          }
        }
      } else {
        i++;
      }
    }

    return entities;
  }

  _parseEntity(lines, startIdx, type) {
    const entity = { type: type };
    let i = startIdx + 1;
    const groups = {};

    while (i < lines.length) {
      if (lines[i]?.trim() === '0' && (lines[i+1]?.trim() === 'ENDSEC' ||
          ['LINE', 'CIRCLE', 'ARC', 'LWPOLYLINE', 'POLYLINE', 'TEXT', 'MTEXT'].includes(lines[i+1]?.trim()))) {
        break;
      }

      const code = lines[i]?.trim();
      const value = lines[i+1]?.trim();
      if (code && value !== undefined) {
        groups[code] = value;
        i += 2;
      } else {
        i++;
      }
    }

    switch (type) {
      case 'LINE':
        entity.x1 = parseFloat(groups['10'] || 0);
        entity.y1 = parseFloat(groups['20'] || 0);
        entity.x2 = parseFloat(groups['11'] || 0);
        entity.y2 = parseFloat(groups['21'] || 0);
        entity.color = groups['62'] ? parseInt(groups['62']) : null;
        break;

      case 'CIRCLE':
        entity.cx = parseFloat(groups['10'] || 0);
        entity.cy = parseFloat(groups['20'] || 0);
        entity.r = parseFloat(groups['40'] || 1);
        entity.color = groups['62'] ? parseInt(groups['62']) : null;
        break;

      case 'ARC':
        entity.cx = parseFloat(groups['10'] || 0);
        entity.cy = parseFloat(groups['20'] || 0);
        entity.r = parseFloat(groups['40'] || 1);
        entity.startAngle = parseFloat(groups['50'] || 0);
        entity.endAngle = parseFloat(groups['51'] || 360);
        entity.color = groups['62'] ? parseInt(groups['62']) : null;
        break;

      case 'LWPOLYLINE': {
        const numVerts = parseInt(groups['90'] || '0');
        const vertsPerVertex = parseInt(groups['70'] === '1' ? '2' : '2');
        entity.points = [];
        entity.closed = groups['70'] === '1';

        let vi = i;
        let vertexCount = 0;
        let x = 0, y = 0;
        while (vi < lines.length && vertexCount < numVerts) {
          const code = lines[vi]?.trim();
          const value = lines[vi+1]?.trim();
          if (code === '10') { x = parseFloat(value || 0); }
          else if (code === '20') {
            y = parseFloat(value || 0);
            entity.points.push({ x, y });
            vertexCount++;
          }
          vi += 2;
        }
        i = vi;
        break;
      }

      case 'TEXT':
      case 'MTEXT':
        entity.x = parseFloat(groups['10'] || 0);
        entity.y = parseFloat(groups['20'] || 0);
        entity.text = groups['1'] || '';
        entity.height = parseFloat(groups['40'] || '14');
        entity.color = groups['62'] ? parseInt(groups['62']) : null;
        break;
    }

    entity._endIndex = i;
    return entity;
  }

  // DXF ACI color to hex
  _dxfColorToHex(aci) {
    const dxfColors = {
      1: '#FF0000', 2: '#FFFF00', 3: '#00FF00', 4: '#00FFFF',
      5: '#0000FF', 6: '#FF00FF', 7: '#FFFFFF', 8: '#808080',
      9: '#C0C0C0', 250: '#000000', 251: '#404040', 252: '#808080',
      253: '#C0C0C0', 254: '#FFFFFF', 255: '#FF0000'
    };
    return dxfColors[aci] || '#FFFFFF';
  }
}

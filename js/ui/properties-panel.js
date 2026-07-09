// ===== Properties Panel UI =====
class PropertiesPanel {
  constructor() {
    this._panel = document.getElementById('properties-panel');
    this._content = document.getElementById('properties-content');
  }

  update(obj) {
    if (!obj) {
      this._content.innerHTML = '<div class="empty-state">Selecione um objeto para ver suas propriedades</div>';
      return;
    }

    let html = '';

    // Type info
    html += '<div class="prop-group">';
    html += `<div class="prop-group-title">${this._typeLabel(obj.type)}</div>`;
    html += this._propRow('Tipo', obj.type, false);
    html += this._propRow('ID', obj.id, false);

    // Layer
    const layerName = window.cadApp?.scene.layers[obj.layer]?.name || `Camada ${obj.layer}`;
    html += `<div class="prop-row">
      <span class="prop-label">Camada</span>
      <div class="prop-value">
        <select onchange="window.cadApp.changeObjectLayer(${obj.id}, parseInt(this.value))">
          ${window.cadApp?.scene.layers.map((l, i) => `<option value="${i}" ${i === obj.layer ? 'selected' : ''}>${l.name}</option>`).join('')}
        </select>
      </div>
    </div>`;

    html += '</div>';

    // Geometry properties
    html += '<div class="prop-group"><div class="prop-group-title">Geometria</div>';
    html += this._geometryProps(obj);
    html += '</div>';

    // Appearance
    html += '<div class="prop-group"><div class="prop-group-title">Aparencia</div>';
    const colorVal = obj.color || '#FFFFFF';
    html += `<div class="prop-row">
      <span class="prop-label">Cor</span>
      <div class="prop-value">
        <input type="color" value="${colorVal}" onchange="window.cadApp.changeObjectColor(${obj.id}, this.value)">
      </div>
    </div>`;

    html += `<div class="prop-row">
      <span class="prop-label">Espessura</span>
      <div class="prop-value">
        <input type="number" value="${obj.lineWidth || 1}" min="0.5" max="20" step="0.5"
          onchange="window.cadApp.changeObjectLineWidth(${obj.id}, parseFloat(this.value))">
      </div>
    </div>`;

    html += `<div class="prop-row">
      <span class="prop-label">Estilo</span>
      <div class="prop-value">
        <select onchange="window.cadApp.changeObjectLineStyle(${obj.id}, this.value)">
          <option value="solid" ${obj.lineStyle === 'solid' ? 'selected' : ''}>Solida</option>
          <option value="dashed" ${obj.lineStyle === 'dashed' ? 'selected' : ''}>Tracejada</option>
          <option value="dotted" ${obj.lineStyle === 'dotted' ? 'selected' : ''}>Pontilhada</option>
        </select>
      </div>
    </div>`;

    html += '</div>';

    // Delete button
    html += `<div class="prop-row" style="margin-top:12px;">
      <button onclick="window.cadApp.deleteSelected()" style="width:100%;padding:6px;background:var(--danger-color);color:#fff;border:none;border-radius:4px;cursor:pointer;">Excluir Objeto</button>
    </div>`;

    this._content.innerHTML = html;
  }

  _typeLabel(type) {
    const labels = {
      line: 'Linha', circle: 'Circulo', rectangle: 'Retangulo',
      polyline: 'Polilinha', arc: 'Arco', polygon: 'Poligono',
      dimension: 'Cota', text: 'Texto'
    };
    return labels[type] || type;
  }

  _propRow(label, value, editable) {
    if (editable) {
      return `<div class="prop-row"><span class="prop-label">${label}</span><div class="prop-value"><input type="text" value="${value}"></div></div>`;
    }
    return `<div class="prop-row"><span class="prop-label">${label}</span><span>${value}</span></div>`;
  }

  _geometryProps(obj) {
    let html = '';
    switch (obj.type) {
      case 'line':
        html += this._propRow('X1', obj.x1.toFixed(2));
        html += this._propRow('Y1', obj.y1.toFixed(2));
        html += this._propRow('X2', obj.x2.toFixed(2));
        html += this._propRow('Y2', obj.y2.toFixed(2));
        html += this._propRow('Comprimento', MathUtil.dist(obj.x1, obj.y1, obj.x2, obj.y2).toFixed(2));
        break;
      case 'circle':
        html += this._propRow('Centro X', obj.cx.toFixed(2));
        html += this._propRow('Centro Y', obj.cy.toFixed(2));
        html += this._propRow('Raio', obj.r.toFixed(2));
        html += this._propRow('Circunferencia', (2 * Math.PI * obj.r).toFixed(2));
        break;
      case 'rectangle':
        html += this._propRow('X1', obj.x1.toFixed(2));
        html += this._propRow('Y1', obj.y1.toFixed(2));
        html += this._propRow('X2', obj.x2.toFixed(2));
        html += this._propRow('Y2', obj.y2.toFixed(2));
        html += this._propRow('Largura', Math.abs(obj.x2 - obj.x1).toFixed(2));
        html += this._propRow('Altura', Math.abs(obj.y2 - obj.y1).toFixed(2));
        break;
      case 'polyline':
        html += this._propRow('Pontos', obj.points.length);
        html += this._propRow('Fechada', obj.closed ? 'Sim' : 'Nao');
        obj.points.forEach((p, i) => {
          html += this._propRow(`P${i+1} X`, p.x.toFixed(2));
          html += this._propRow(`P${i+1} Y`, p.y.toFixed(2));
        });
        break;
      case 'arc':
        html += this._propRow('Centro X', obj.cx.toFixed(2));
        html += this._propRow('Centro Y', obj.cy.toFixed(2));
        html += this._propRow('Raio', obj.r.toFixed(2));
        html += this._propRow('Angulo Inicial', MathUtil.radToDeg(obj.startAngle).toFixed(1) + '°');
        html += this._propRow('Angulo Final', MathUtil.radToDeg(obj.endAngle).toFixed(1) + '°');
        break;
      case 'polygon':
        html += this._propRow('Lados', obj.points.length);
        obj.points.forEach((p, i) => {
          html += this._propRow(`V${i+1} X`, p.x.toFixed(2));
          html += this._propRow(`V${i+1} Y`, p.y.toFixed(2));
        });
        break;
      case 'dimension':
        html += this._propRow('Tipo Cota', obj.dimType || 'N/A');
        html += this._propRow('Valor', obj.label);
        html += this._propRow('P1 X', obj.p1x.toFixed(2));
        html += this._propRow('P1 Y', obj.p1y.toFixed(2));
        html += this._propRow('P2 X', obj.p2x.toFixed(2));
        html += this._propRow('P2 Y', obj.p2y.toFixed(2));
        break;
      case 'text':
        html += `<div class="prop-row"><span class="prop-label">Texto</span><div class="prop-value"><input type="text" value="${obj.text}" onchange="window.cadApp.changeObjectText(${obj.id}, this.value)"></div></div>`;
        html += this._propRow('X', obj.x.toFixed(2));
        html += this._propRow('Y', obj.y.toFixed(2));
        html += this._propRow('Tamanho', obj.size.toFixed(1));
        break;
    }
    return html;
  }

  toggle() {
    const sidebar = document.getElementById('sidebar-right');
    sidebar.classList.toggle('hidden');
  }
}

// Global helper
window.updatePropertiesPanel = function() {
  if (window.cadApp?.propertiesPanel) {
    const sel = window.cadApp.scene.selected;
    if (sel.length === 1) {
      window.cadApp.propertiesPanel.update(sel[0]);
    } else if (sel.length > 1) {
      window.cadApp.propertiesPanel._content.innerHTML = `<div class="empty-state">${sel.length} objetos selecionados</div>`;
    } else {
      window.cadApp.propertiesPanel.update(null);
    }
  }
};

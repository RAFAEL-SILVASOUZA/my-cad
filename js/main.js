// ===== MyCAD - Main Entry Point =====
class MyCAD {
  constructor() {
    // Core
    this.canvas = document.getElementById('cad-canvas');
    this.scene = new SceneGraph();
    this.coords = new CoordinateSystem(this.canvas);

    // Features
    this.grid = new Grid();
    this.osnap = new OSNAP(this.scene, this.coords);
    this.autocomplete = new Autocomplete(this.scene, this.coords);
    this.dimensioning = new Dimensioning(this.scene, this.coords);
    this.undoRedo = new UndoRedo(this.scene);

    // Engine
    this.engine = new Engine(this.canvas, this.scene, this.coords);
    this.engine.grid = this.grid;
    this.engine.osnap = this.osnap;
    this.engine.autocomplete = this.autocomplete;
    this.engine.undoRedo = this.undoRedo;

    // Zoom/Pan
    this.zoomPan = new ZoomPan(this.canvas, this.coords, this.engine);

    // Tools
    this.tools = {
      select: new SelectionTool(),
      line: new LineTool(),
      polyline: new PolylineTool(),
      circle: new CircleTool(),
      rectangle: new RectangleTool(),
      arc: new ArcTool(),
      polygon: new PolygonTool(),
      text: new TextTool(),
      move: new MoveTool(),
      rotate: new RotateTool(),
      mirror: new MirrorTool(),
      scale: new ScaleTool()
    };
    this._activeTool = 'select';

    // UI
    this.menuBar = new MenuBar();
    this.toolbar = new Toolbar();
    this.cmdLine = new CommandLine();
    this.statusBar = new StatusBar();
    this.propertiesPanel = new PropertiesPanel();
    this.themeToggle = new ThemeToggle();

    // IO
    this.saveLoad = new SaveLoad(this.scene);
    this.exportSVG = new ExportSVG(this.scene, this.coords);
    this.exportPNG = new ExportPNG(this.canvas, this.scene, this.coords);
    this.importDXF = new ImportDXF(this.scene);

    // Layer management
    this._initLayers();

    // Crosshair
    this._initCrosshair();

    // Bind events
    this._bindCanvasEvents();
    this._bindKeyboardEvents();

    // Start render loop
    this.engine.render();

    // Set initial tool
    this.selectTool('select');

    // Initial zoom extents (center view)
    setTimeout(() => {
      this.coords.resize();
      this.statusBar.setGridActive(this.grid.enabled);
      this.statusBar.setOSnapActive(this.osnap.enabled);
      window.updateZoomDisplay();
    }, 100);

    // Auto-save every 30 seconds
    setInterval(() => this.saveLoad.autoSave(), 30000);

    // Check for auto-saved draft
    this._checkAutoSave();

    // Expose globally for callbacks
    window.cadApp = this;
  }

  // ===== Tool Management =====
  selectTool(name) {
    // Deactivate current tool
    if (this.tools[this._activeTool]) {
      this.tools[this._activeTool].deactivate(this.engine);
    }

    this._activeTool = name;
    this.toolbar.setActiveTool(name);
    this.statusBar.updateTool(this.tools[name]?.title || name);

    // Activate new tool
    if (this.tools[name]) {
      this.engine.setTool(this.tools[name]);
      this.tools[name].activate(this.engine);
    } else {
      this.engine.setTool(null);
    }

    // Clear autocomplete
    this.autocomplete.clear();

    // Special tools that aren't in the tools map
    switch (name) {
      case 'zoom':
        this._activeTool = 'select';
        this.engine.setTool(this.tools.select);
        if (window.cmdLine) window.cmdLine.output('Zoom: use scroll wheel ou duplo clique para ajustar a tela.');
        break;
      case 'pan':
        this._activeTool = 'select';
        this.engine.setTool(this.tools.select);
        if (window.cmdLine) window.cmdLine.output('Pan: segure Shift + arraste no canvas.');
        break;
      case 'dim-horizontal':
        this._startDimension('horizontal');
        return;
      case 'dim-vertical':
        this._startDimension('vertical');
        return;
      case 'dim-aligned':
        this._startDimension('aligned');
        return;
      case 'dim-angular':
        this._startDimension('angular');
        return;
    }
  }

  // ===== Dimension Tools =====
  _startDimension(type) {
    this._dimMode = type;
    this._dimP1 = null;

    // Temporarily use a special mode
    this.engine.setTool({
      name: 'dimension',
      isDrawingTool: true,
      preview: () => {},
      onMouseDown: (e, eng) => {
        const world = this._getSnapPoint(e);
        if (!this._dimP1) {
          this._dimP1 = { x: world.x, y: world.y };
          if (window.cmdLine) {
            if (type === 'angular') window.cmdLine.prompt('Especifique vertice do angulo:');
            else window.cmdLine.prompt('Especifique segundo ponto:');
          }
        } else {
          if (type === 'angular' && !this._dimVertex) {
            this._dimVertex = { x: world.x, y: world.y };
            if (window.cmdLine) window.cmdLine.prompt('Especifique segundo ponto da cota angular:');
          } else {
            this._createDimension(world);
          }
        }
      },
      onMouseMove: (e, eng) => {
        const world = this._getSnapPoint(e);
        eng.setMouseWorld(world.x, world.y);
        if (this.osnap.enabled) {
          this.osnap.currentSnap = this.osnap.findSnap(world.x, world.y);
        }
      },
      onKey: (e, eng) => {
        if (e.key === 'Escape') {
          this._dimMode = null;
          this._dimP1 = null;
          this._dimVertex = null;
          this.selectTool('select');
        }
      }
    });

    const labels = { horizontal: 'Horizontal', vertical: 'Vertical', aligned: 'Alinhada', angular: 'Angular' };
    if (window.cmdLine) window.cmdLine.prompt(`Cota ${labels[type]}: Especifique primeiro ponto:`);
  }

  _createDimension(p2) {
    let dim;
    switch (this._dimMode) {
      case 'horizontal':
        dim = this.dimensioning.createHorizontalDim(this._dimP1, p2);
        break;
      case 'vertical':
        dim = this.dimensioning.createVerticalDim(this._dimP1, p2);
        break;
      case 'aligned':
        dim = this.dimensioning.createAlignedDim(this._dimP1, p2);
        break;
      case 'angular':
        if (this._dimVertex) {
          dim = this.dimensioning.createAngularDim(this._dimP1, this._dimVertex, p2);
        }
        break;
    }

    if (dim) {
      this.undoRedo.push('draw-dimension');
      if (window.cmdLine) window.cmdLine.output(`Cota criada: ${dim.label}`);
    }

    this._dimP1 = null;
    this._dimVertex = null;
    // Stay in dimension mode for multiple dims
  }

  _getSnapPoint(e) {
    let world = this.coords.screenToWorld(e.clientX, e.clientY);
    if (this.osnap.enabled) {
      const snap = this.osnap.findSnap(world.x, world.y);
      if (snap) world = { x: snap.x, y: snap.y };
    }
    if (this.grid.snapEnabled) {
      world = this.grid.snapToWorld(world.x, world.y);
    }
    return world;
  }

  // ===== Canvas Events =====
  _bindCanvasEvents() {
    this.canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0 || e.button === 1) {
        const tool = this.engine._currentTool;
        if (tool && tool.onMouseDown) tool.onMouseDown(e, this.engine);
      }
    });

    this.canvas.addEventListener('mousemove', (e) => {
      const world = this.coords.screenToWorld(e.clientX, e.clientY);
      this.engine.setMouseWorld(world.x, world.y);

      // Update crosshair
      this._updateCrosshair(e);

      // Update coords display
      this.statusBar.updateCoords(world.x, world.y);

      const tool = this.engine._currentTool;
      if (tool && tool.onMouseMove) tool.onMouseMove(e, this.engine);
    });

    this.canvas.addEventListener('mouseup', (e) => {
      const tool = this.engine._currentTool;
      if (tool && tool.onMouseUp) tool.onMouseUp(e, this.engine);
    });

    // Prevent context menu on canvas
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _bindKeyboardEvents() {
    document.addEventListener('keydown', (e) => {
      // Don't handle if typing in input
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      // Track shift key for angle constraints
      if (e.key === 'Shift') {
        this.engine.setShiftHeld(true);
        return;
      }

      // Tool shortcuts
      if (!e.ctrlKey && !e.metaKey) {
        switch (e.key.toLowerCase()) {
          case 'l': this.selectTool('line'); return;
          case 'c': this.selectTool('circle'); return;
          case 'r': this.selectTool('rectangle'); return;
          case 'p': this.selectTool('polyline'); return;
          case 'a': this.selectTool('arc'); return;
          case 'g': this.selectTool('polygon'); return;
          case 'v': this.selectTool('select'); return;
          case 'm': this.selectTool('move'); return;
          case 't': this.selectTool('text'); return;
        }

        // Two-key shortcuts
        if (e.key.toLowerCase() === 'r' && e.shiftKey) {
          this.selectTool('rotate'); return;
        }
      }

      // Ctrl shortcuts
      if (e.ctrlKey || e.metaKey) {
        switch (e.key.toLowerCase()) {
          case 'z':
            e.preventDefault();
            if (this.undoRedo.undo()) {
              this.cmdLine.output('Desfeito.');
              updatePropertiesPanel();
            }
            return;
          case 'y':
            e.preventDefault();
            if (this.undoRedo.redo()) {
              this.cmdLine.output('Refeito.');
              updatePropertiesPanel();
            }
            return;
          case 's':
            e.preventDefault();
            this.saveLoad.save();
            return;
          case 'a':
            e.preventDefault();
            this.scene.selectAll();
            updatePropertiesPanel();
            return;
          case 'n':
            e.preventDefault();
            this.saveLoad.new();
            return;
          case 'o':
            e.preventDefault();
            this.saveLoad.open();
            return;
          case 't':
            e.preventDefault();
            this.themeToggle.toggle();
            return;
        }
        return;
      }

      // Function keys
      switch (e.key) {
        case 'F3':
          e.preventDefault();
          this.toggleOSnap();
          return;
        case 'F7':
          e.preventDefault();
          this.toggleGrid();
          return;
        case 'F8':
          e.preventDefault();
          this.toggleOrtho();
          return;
        case 'F11':
          e.preventDefault();
          if (!document.fullscreenElement) document.documentElement.requestFullscreen();
          else document.exitFullscreen();
          return;
        case 'Delete': {
          e.preventDefault();
          const tool = this.engine._currentTool;
          if (tool && tool.onKey) tool.onKey(e, this.engine);
          // Fallback: if tool didn't handle it and there are selected objects
          if (this.scene.selected.length > 0) {
            this.deleteSelected();
          }
          return;
        }
        case 'Escape': {
          const tool = this.engine._currentTool;
          if (tool && tool.onKey) tool.onKey(e, this.engine);
          this.autocomplete.clear();
          this.osnap.currentSnap = null;
          return;
        }
        case 'Enter':
        case ' ': {
          e.preventDefault();
          const tool = this.engine._currentTool;
          if (tool && tool.onKey) tool.onKey(e, this.engine);
          return;
        }
      }

      // Pass to active tool
      const tool = this.engine._currentTool;
      if (tool && tool.onKey) tool.onKey(e, this.engine);
    });

    document.addEventListener('keyup', (e) => {
      if (e.key === 'Shift') {
        this.engine.setShiftHeld(false);
      }
    });
  }

  // ===== Crosshair =====
  _initCrosshair() {
    this._crossH = document.getElementById('crosshair-h');
    this._crossV = document.getElementById('crosshair-v');
  }

  _updateCrosshair(e) {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (this._crossH) {
      this._crossH.style.top = y + 'px';
    }
    if (this._crossV) {
      this._crossV.style.left = x + 'px';
    }
  }

  // ===== Layers =====
  _initLayers() {
    const addBtn = document.getElementById('add-layer-btn');
    addBtn.addEventListener('click', () => this.addLayer());
    this.refreshLayerList();
  }

  addLayer() {
    const name = prompt('Nome da camada:', `Camada ${this.scene.layers.length}`);
    if (name) {
      this.scene.addLayer(name);
      this.refreshLayerList();
    }
  }

  refreshLayerList() {
    const list = document.getElementById('layer-list');
    let html = '';
    this.scene.layers.forEach((layer, i) => {
      const active = i === this.scene.activeLayer ? 'active' : '';
      const locked = layer.locked ? 'locked' : '';
      html += `<div class="layer-item ${active} ${locked}" data-layer="${i}">
        <svg class="layer-visibility" onclick="event.stopPropagation(); window.cadApp.toggleLayerVisibility(${i})" viewBox="0 0 24 24" width="16" height="16">
          ${layer.visible
            ? '<path d="M12 4C6 4 2 12 2 12s4 8 10 8 10-8 10-8-4-8-10-8zm0 12a4 4 0 1 1 0-8 4 4 0 0 1 0 8z" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/>'
            : '<path d="M3 3l18 18M12 4C6 4 2 12 2 12s1.5 3 4 5M12 4c6 0 10 8 10 8s-1.5 3-4 5M12 4c-2 2-4 5-5 8M12 4c2 2 4 5 5 8" stroke="currentColor" fill="none" stroke-width="1.5"/>'
          }
        </svg>
        <div class="layer-color" style="background:${layer.color}" onclick="event.stopPropagation(); window.cadApp.changeLayerColor(${i})"></div>
        <span class="layer-name" ondblclick="event.stopPropagation(); window.cadApp.renameLayer(${i})">${layer.name}</span>
        <svg class="layer-lock" onclick="event.stopPropagation(); window.cadApp.toggleLayerLock(${i})" viewBox="0 0 24 24" width="16" height="16">
          ${layer.locked
            ? '<rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11V7a4 4 0 1 1 8 0v4" fill="none" stroke="currentColor" stroke-width="2"/>'
            : '<rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11V7a4 4 0 0 1 7.5-1.5" fill="none" stroke="currentColor" stroke-width="2"/>'
          }
        </svg>
      </div>`;
    });
    list.innerHTML = html;

    // Click to set active layer
    list.querySelectorAll('.layer-item').forEach(item => {
      item.addEventListener('click', () => {
        const idx = parseInt(item.dataset.layer);
        this.scene.setActiveLayer(idx);
        this.refreshLayerList();
      });
    });
  }

  toggleLayerVisibility(idx) {
    this.scene.layers[idx].visible = !this.scene.layers[idx].visible;
    this.refreshLayerList();
  }

  toggleLayerLock(idx) {
    this.scene.layers[idx].locked = !this.scene.layers[idx].locked;
    this.refreshLayerList();
  }

  renameLayer(idx) {
    const name = prompt('Renomear camada:', this.scene.layers[idx].name);
    if (name) {
      this.scene.renameLayer(idx, name);
      this.refreshLayerList();
    }
  }

  changeLayerColor(idx) {
    const color = prompt('Cor (hex):', this.scene.layers[idx].color);
    if (color && /^#[0-9a-fA-F]{6}$/.test(color)) {
      this.scene.layers[idx].color = color;
      this.refreshLayerList();
    }
  }

  // ===== Object Property Changes =====
  changeObjectLayer(objId, layerIdx) {
    const obj = this.scene.objects.find(o => o.id === objId);
    if (obj) { obj.layer = layerIdx; updatePropertiesPanel(); }
  }

  changeObjectColor(objId, color) {
    const obj = this.scene.objects.find(o => o.id === objId);
    if (obj) { obj.color = color; updatePropertiesPanel(); }
  }

  changeObjectLineWidth(objId, width) {
    const obj = this.scene.objects.find(o => o.id === objId);
    if (obj) { obj.lineWidth = width; updatePropertiesPanel(); }
  }

  changeObjectLineStyle(objId, style) {
    const obj = this.scene.objects.find(o => o.id === objId);
    if (obj) { obj.lineStyle = style; updatePropertiesPanel(); }
  }

  changeObjectText(objId, text) {
    const obj = this.scene.objects.find(o => o.id === objId);
    if (obj) { obj.text = text; updatePropertiesPanel(); }
  }

  deleteSelected() {
    if (this.scene.selected.length > 0) {
      this.undoRedo.push('delete');
      const count = this.scene.selected.length;
      this.scene.removeObjects([...this.scene.selected]);
      this.cmdLine.output(`${count} objeto(s) excluído(s).`);
      updatePropertiesPanel();
    }
  }

  // ===== Toggle Functions =====
  toggleOSnap() {
    const active = this.osnap.toggle();
    this.statusBar.setOSnapActive(active);
    this.cmdLine.output(`OSNAP ${active ? 'ativado' : 'desativado'}.`);
  }

  toggleGrid() {
    const active = this.grid.toggle();
    this.statusBar.setGridActive(active);
    this.cmdLine.output(`Grade ${active ? 'ativada' : 'desativada'}.`);
  }

  toggleOrtho() {
    this.engine.setOrthoMode(!this.engine.isOrthoMode());
    this.statusBar.setOrthoActive(this.engine.isOrthoMode());
    this.cmdLine.output(`Ortho ${this.engine.isOrthoMode() ? 'ativado' : 'desativado'}.`);
  }

  // ===== Zoom Extents =====
  zoomExtents() {
    if (this.scene.objects.length > 0) {
      this.coords.zoomExtents(this.scene);
    } else {
      // Center view
      const rect = this.canvas.getBoundingClientRect();
      this.coords.offsetX = rect.width / 2;
      this.coords.offsetY = rect.height / 2;
      this.coords.scale = 1;
      this.coords.originX = 0;
      this.coords.originY = 0;
    }
    window.updateZoomDisplay();
  }

  // ===== Menu Actions =====
  handleMenuAction(action) {
    switch (action) {
      case 'new': this.saveLoad.new(); break;
      case 'open': this.saveLoad.open(); break;
      case 'save': this.saveLoad.save(); break;
      case 'save-as': this.saveLoad.save(); break;
      case 'import-dxf': this.saveLoad.open(); break;

      case 'undo':
        if (this.undoRedo.undo()) { this.cmdLine.output('Desfeito.'); updatePropertiesPanel(); }
        break;
      case 'redo':
        if (this.undoRedo.redo()) { this.cmdLine.output('Refeito.'); updatePropertiesPanel(); }
        break;
      case 'cut':
        // Copy and delete
        this._clipboard = this.scene.selected.map(o => JSON.parse(JSON.stringify(o)));
        this.undoRedo.push('cut');
        this.scene.removeObjects([...this.scene.selected]);
        updatePropertiesPanel();
        break;
      case 'copy':
        this._clipboard = this.scene.selected.map(o => JSON.parse(JSON.stringify(o)));
        this.cmdLine.output(`${this._clipboard.length} objeto(s) copiado(s).`);
        break;
      case 'paste':
        if (this._clipboard && this._clipboard.length > 0) {
          this.undoRedo.push('paste');
          this.scene.clearSelection();
          for (const data of this._clipboard) {
            const obj = { ...data, id: this.scene.nextId++ };
            if (obj.points) obj.points = [...obj.points];
            this.scene.objects.push(obj);
            this.scene.select(obj);
          }
          updatePropertiesPanel();
        }
        break;
      case 'delete': this.deleteSelected(); break;
      case 'select-all': this.scene.selectAll(); updatePropertiesPanel(); break;

      case 'zoom-in':
        this.coords.zoomAt(window.innerWidth/2, window.innerHeight/2, 1.5);
        window.updateZoomDisplay();
        break;
      case 'zoom-out':
        this.coords.zoomAt(window.innerWidth/2, window.innerHeight/2, 1/1.5);
        window.updateZoomDisplay();
        break;
      case 'zoom-extents': this.zoomExtents(); break;

      case 'toggle-grid': this.toggleGrid(); break;
      case 'toggle-grid-snap':
        this.grid.snapEnabled = !this.grid.snapEnabled;
        this.cmdLine.output(`Snap a grade ${this.grid.snapEnabled ? 'ativado' : 'desativado'}.`);
        break;
      case 'toggle-theme': this.themeToggle.toggle(); break;
      case 'fullscreen':
        if (!document.fullscreenElement) document.documentElement.requestFullscreen();
        else document.exitFullscreen();
        break;

      // Drawing tools
      case 'tool-line': this.selectTool('line'); break;
      case 'tool-polyline': this.selectTool('polyline'); break;
      case 'tool-rectangle': this.selectTool('rectangle'); break;
      case 'tool-circle': this.selectTool('circle'); break;
      case 'tool-arc': this.selectTool('arc'); break;
      case 'tool-polygon': this.selectTool('polygon'); break;
      case 'tool-text': this.selectTool('text'); break;

      // Modify tools
      case 'tool-move': this.selectTool('move'); break;
      case 'tool-copy':
        this.selectTool('move');
        if (this.tools.move) this.tools.move._clone = true;
        break;
      case 'tool-rotate': this.selectTool('rotate'); break;
      case 'tool-scale': this.selectTool('scale'); break;
      case 'tool-mirror': this.selectTool('mirror'); break;

      // Dimension tools
      case 'dim-horizontal': this.selectTool('dim-horizontal'); break;
      case 'dim-vertical': this.selectTool('dim-vertical'); break;
      case 'dim-aligned': this.selectTool('dim-aligned'); break;
      case 'dim-angular': this.selectTool('dim-angular'); break;

      // Window toggles
      case 'toggle-properties':
        document.getElementById('sidebar-right').classList.toggle('hidden');
        break;
      case 'toggle-layers':
        const lp = document.getElementById('layers-panel');
        lp.style.display = lp.style.display === 'none' ? 'flex' : 'none';
        break;
      case 'toggle-commandline':
        this.cmdLine.toggle();
        break;

      // Help
      case 'shortcuts': this._showShortcutsDialog(); break;
      case 'about': this._showAboutDialog(); break;

      // Export
      case 'export-svg': this.exportSVG.export(); break;
      case 'export-png': {
        const scale = prompt('Escala de exportacao (1, 2, ou 4):', '2');
        if (scale) this.exportPNG.export(parseInt(scale) || 2);
        break;
      }
    }
  }

  // ===== Command Execution =====
  executeCommand(cmd) {
    const parts = cmd.toLowerCase().trim().split(/\s+/);
    const command = parts[0];

    switch (command) {
      // Drawing commands
      case 'linha': case 'line': case 'l': this.selectTool('line'); break;
      case 'circulo': case 'circle': case 'c': this.selectTool('circle'); break;
      case 'retangulo': case 'rectangle': case 'r': this.selectTool('rectangle'); break;
      case 'polilinha': case 'polyline': case 'p': this.selectTool('polyline'); break;
      case 'arco': case 'arc': case 'a': this.selectTool('arc'); break;
      case 'poligono': case 'polygon': case 'g': this.selectTool('polygon'); break;
      case 'texto': case 'text': case 't': this.selectTool('text'); break;

      // Modify commands
      case 'mover': case 'move': case 'm': this.selectTool('move'); break;
      case 'rotacionar': case 'rotate': case 'ro': this.selectTool('rotate'); break;
      case 'espelhar': case 'mirror': this.selectTool('mirror'); break;
      case 'escalar': case 'scale': case 'sc': this.selectTool('scale'); break;

      // Dimension commands
      case 'cota-h': case 'cota-horizontal': case 'dh': this.selectTool('dim-horizontal'); break;
      case 'cota-v': case 'cota-vertical': case 'dv': this.selectTool('dim-vertical'); break;
      case 'cota-a': case 'cota-alinhada': case 'da': this.selectTool('dim-aligned'); break;
      case 'cota-g': case 'cota-angular': case 'dg': this.selectTool('dim-angular'); break;

      // Edit commands
      case 'desfazer': case 'undo': case 'u':
        if (this.undoRedo.undo()) this.cmdLine.output('Desfeito.');
        else this.cmdLine.output('Nada para desfazer.');
        updatePropertiesPanel();
        break;
      case 'refazer': case 'redo':
        if (this.undoRedo.redo()) this.cmdLine.output('Refeito.');
        else this.cmdLine.output('Nada para refazer.');
        updatePropertiesPanel();
        break;
      case 'apagar': case 'erase': case 'delete': this.deleteSelected(); break;

      // File commands
      case 'salvar': case 'save': this.saveLoad.save(); break;
      case 'abrir': case 'open': this.saveLoad.open(); break;
      case 'novo': case 'new': this.saveLoad.new(); break;

      // View commands
      case 'zoom':
        if (parts[1] === 'extents' || parts[1] === 'e') this.zoomExtents();
        else if (parts[1] === 'in' || parts[1] === '+') {
          this.coords.zoomAt(window.innerWidth/2, window.innerHeight/2, 1.5);
          window.updateZoomDisplay();
        } else if (parts[1] === 'out' || parts[1] === '-') {
          this.coords.zoomAt(window.innerWidth/2, window.innerHeight/2, 1/1.5);
          window.updateZoomDisplay();
        }
        break;
      case 'selecionar': case 'select': case 'v': this.selectTool('select'); break;

      // Toggle commands
      case 'grade': case 'grid': this.toggleGrid(); break;
      case 'osnap': this.toggleOSnap(); break;
      case 'ortho': this.toggleOrtho(); break;
      case 'tema': case 'theme': this.themeToggle.toggle(); break;

      // Export
      case 'export-svg': this.exportSVG.export(); break;
      case 'export-png': this.exportPNG.export(2); break;

      default:
        this.cmdLine.output(`Comando desconhecido: "${command}". Digite "ajuda" para ver os comandos.`);
    }
  }

  // ===== Dialogs =====
  _showShortcutsDialog() {
    const shortcuts = [
      ['L', 'Ferramenta Linha'],
      ['C', 'Ferramenta Circulo'],
      ['R', 'Ferramenta Retangulo'],
      ['P', 'Ferramenta Polilinha'],
      ['A', 'Ferramenta Arco'],
      ['G', 'Ferramenta Poligono'],
      ['V', 'Ferramenta Selecao'],
      ['M', 'Ferramenta Mover'],
      ['T', 'Ferramenta Texto'],
      ['Delete', 'Excluir selecionado'],
      ['Ctrl+Z', 'Desfazer'],
      ['Ctrl+Y', 'Refazer'],
      ['Ctrl+S', 'Salvar'],
      ['Ctrl+A', 'Selecionar tudo'],
      ['Ctrl+N', 'Novo desenho'],
      ['Ctrl+O', 'Abrir arquivo'],
      ['Ctrl+T', 'Alternar tema'],
      ['F3', 'Toggle OSNAP'],
      ['F7', 'Toggle Grade'],
      ['F8', 'Toggle Ortho'],
      ['Shift', 'Restringir angulo (45°)'],
      ['Esc', 'Cancelar operacao'],
      ['Enter', 'Confirmar / Repetir'],
      ['Scroll', 'Zoom'],
      ['Duplo clique', 'Zoom Extents'],
      ['Shift+Arrastar', 'Pan / Box Zoom'],
    ];

    let gridHtml = shortcuts.map(([k, v]) => `<kbd>${k}</kbd><span>${v}</span>`).join('');

    this._showModal('Atalhos de Teclado', `
      <div class="shortcuts-grid">${gridHtml}</div>
    `, [{ label: 'Fechar', primary: true }]);
  }

  _showAboutDialog() {
    this._showModal('Sobre o MyCAD', `
      <p><strong>MyCAD</strong> - Editor de Desenho Tecnico 2D</p>
      <p>Versao 1.0</p>
      <p>Aplicacao web de desenho tecnico inspirada no AutoCAD.</p>
      <p>Construida com HTML5 Canvas, JavaScript vanilla e CSS3.</p>
    `, [{ label: 'Fechar', primary: true }]);
  }

  _showModal(title, content, buttons) {
    // Remove existing modal
    const existing = document.querySelector('.modal-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal-box">
        <h3>${title}</h3>
        ${content}
        <div class="modal-buttons">
          ${buttons.map(b => `<button class="modal-btn ${b.primary ? 'primary' : ''}">${b.label}</button>`).join('')}
        </div>
      </div>
    `;

    overlay.querySelectorAll('.modal-btn').forEach(btn => {
      btn.addEventListener('click', () => overlay.remove());
    });

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.remove();
    });

    document.body.appendChild(overlay);
  }

  // ===== Auto-save Check =====
  _checkAutoSave() {
    const draft = Storage.loadAutoSave();
    if (draft && draft.scene) {
      if (window.cmdLine) {
        this.cmdLine.output('Rascunho automatico encontrado.');
      }
      // Offer to restore - for now just silently note it
      // User can manually load via Ctrl+O
    }
  }
}

// ===== Initialize on DOM Ready =====
document.addEventListener('DOMContentLoaded', () => {
  new MyCAD();
});

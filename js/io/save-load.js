// ===== Save / Load (JSON) =====
class SaveLoad {
  constructor(scene) {
    this.scene = scene;
    this._fileName = 'desenho';
    this._fileInput = document.getElementById('file-input');

    this._fileInput.addEventListener('change', (e) => this._onFileSelect(e));
  }

  // Save current scene to JSON file
  save() {
    const data = {
      version: '1.0',
      app: 'MyCAD',
      timestamp: Date.now(),
      scene: this.scene.serialize(),
      activeLayer: this.scene.activeLayer
    };

    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `${this._fileName}.json`;
    a.click();
    URL.revokeObjectURL(url);

    if (window.cmdLine) window.cmdLine.output(`Arquivo salvo: ${this._fileName}.json`);
  }

  // Open file dialog
  open() {
    this._fileInput.click();
  }

  _onFileSelect(e) {
    const file = e.target.files[0];
    if (!file) return;

    this._fileName = file.name.replace(/\.(json|dxf)$/i, '');

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        if (file.name.toLowerCase().endsWith('.dxf')) {
          // DXF import handled by ImportDXF
          if (window.cadApp?.importDXF) {
            window.cadApp.importDXF.import(ev.target.result);
          }
        } else {
          const data = JSON.parse(ev.target.result);
          if (data.scene) {
            this.scene.deserialize(data.scene);
            if (data.activeLayer !== undefined) this.scene.activeLayer = data.activeLayer;
            if (window.cmdLine) window.cmdLine.output(`Arquivo carregado: ${file.name}`);
            if (window.cadApp?.undoRedo) window.cadApp.undoRedo.clear();
          }
        }
      } catch (err) {
        console.error('Failed to load file:', err);
        if (window.cmdLine) window.cmdLine.output(`Erro ao carregar arquivo: ${err.message}`);
      }
    };
    reader.readAsText(file);

    // Reset input so the same file can be loaded again
    this._fileInput.value = '';
  }

  // New drawing
  new() {
    this.scene = new SceneGraph();
    if (window.cadApp) {
      window.cadApp.scene = this.scene;
      window.cadApp.undoRedo.clear();
      if (window.cmdLine) window.cmdLine.output('Novo desenho criado.');
      if (window.updatePropertiesPanel) window.updatePropertiesPanel();
      if (window.cadApp?.layerManager) window.cadApp.layerManager.refresh();
    }
  }

  // Auto-save to localStorage
  autoSave() {
    Storage.autoSave(this.scene);
  }
}

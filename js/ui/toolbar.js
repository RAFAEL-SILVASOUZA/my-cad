// ===== Toolbar UI =====
class Toolbar {
  constructor() {
    this._toolbar = document.getElementById('toolbar');
    this._bindEvents();
  }

  _bindEvents() {
    this._toolbar.querySelectorAll('.tool-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tool = btn.dataset.tool;
        if (window.cadApp) window.cadApp.selectTool(tool);
      });
    });
  }

  setActiveTool(toolName) {
    this._toolbar.querySelectorAll('.tool-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tool === toolName);
    });
  }
}

// ===== Status Bar UI =====
class StatusBar {
  constructor() {
    this._coordsEl = document.getElementById('status-coords');
    this._deltaEl = document.getElementById('status-delta');
    this._toolEl = document.getElementById('status-tool');
    this._zoomEl = document.getElementById('status-zoom');
    this._snapToggle = document.getElementById('snap-toggle');
    this._gridToggle = document.getElementById('grid-toggle');
    this._orthoToggle = document.getElementById('ortho-toggle');

    this._bindToggles();
  }

  _bindToggles() {
    this._snapToggle.addEventListener('click', () => {
      if (window.cadApp) window.cadApp.toggleOSnap();
    });

    this._gridToggle.addEventListener('click', () => {
      if (window.cadApp) window.cadApp.toggleGrid();
    });

    this._orthoToggle.addEventListener('click', () => {
      if (window.cadApp) window.cadApp.toggleOrtho();
    });
  }

  updateCoords(x, y) {
    this._coordsEl.textContent = `X: ${x.toFixed(2)}  Y: ${y.toFixed(2)}`;
  }

  updateDelta(dist, angle) {
    this._deltaEl.textContent = `Dist: ${dist.toFixed(2)}  Âng: ${angle.toFixed(1)}°`;
  }

  updateTool(name) {
    this._toolEl.textContent = name;
  }

  updateZoom(percent) {
    this._zoomEl.textContent = percent + '%';
  }

  setOSnapActive(active) {
    this._snapToggle.classList.toggle('active', active);
  }

  setGridActive(active) {
    this._gridToggle.classList.toggle('active', active);
  }

  setOrthoActive(active) {
    this._orthoToggle.classList.toggle('active', active);
  }
}

// Global helper functions for tools to call
window.updateCoordsDisplay = function(x, y) {
  if (window.cadApp?.statusBar) window.cadApp.statusBar.updateCoords(x, y);
};

window.updateDeltaDisplay = function(dist, angle) {
  if (window.cadApp?.statusBar) window.cadApp.statusBar.updateDelta(dist, angle);
};

window.updateZoomDisplay = function() {
  if (window.cadApp?.statusBar && window.cadApp?.coords) {
    window.cadApp.statusBar.updateZoom(window.cadApp.coords.getZoomPercent());
  }
};

// ===== Zoom and Pan Feature =====
class ZoomPan {
  constructor(canvas, coords, engine) {
    this.canvas = canvas;
    this.coords = coords;
    this.engine = engine;
    this._isPanning = false;
    this._panStart = { x: 0, y: 0 };
    this._zoomBoxStart = null;
    this._zoomBoxEnd = null;

    this._bindEvents();
  }

  _bindEvents() {
    // Mouse wheel zoom
    this.canvas.addEventListener('wheel', (e) => this._onWheel(e), { passive: false });

    // Middle button or Shift+left for pan
    this.canvas.addEventListener('mousedown', (e) => this._onMouseDown(e));
    window.addEventListener('mousemove', (e) => this._onMouseMove(e));
    window.addEventListener('mouseup', (e) => this._onMouseUp(e));

    // Double click for zoom extents
    this.canvas.addEventListener('dblclick', (e) => this._onDblClick(e));
  }

  _onWheel(e) {
    e.preventDefault();
    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX, my = e.clientY;

    // Zoom factor: scroll up = zoom in, down = zoom out
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    this.coords.zoomAt(mx, my, factor);

    // Update status bar zoom display
    if (window.updateZoomDisplay) {
      window.updateZoomDisplay();
    }
  }

  _onMouseDown(e) {
    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    // Middle button or Shift+left click: pan
    if (e.button === 1 || (e.button === 0 && e.shiftKey && !this.engine._currentTool?.isDrawingTool)) {
      this._isPanning = true;
      this._panStart = { x: mx - this.coords.offsetX, y: my - this.coords.offsetY };

      // For shift+click without tool: start zoom box
      if (e.shiftKey && !this.engine._currentTool?.isDrawingTool) {
        this._isPanning = false;
        this._zoomBoxStart = { x: e.clientX, y: e.clientY };
        this._showZoomBox(mx, my);
      }

      e.preventDefault();
      return;
    }

    // Shift+drag for zoom box (only when no drawing tool active)
    if (e.button === 0 && e.shiftKey && !this.engine._currentTool?.isDrawingTool) {
      this._zoomBoxStart = { x: e.clientX, y: e.clientY };
      this._showZoomBox(mx, my);
      e.preventDefault();
    }
  }

  _onMouseMove(e) {
    if (this._isPanning) {
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const dx = mx - this._panStart.x - this.coords.offsetX;
      const dy = my - this._panStart.y - this.coords.offsetY;
      this.coords.pan(dx, dy);
      this._panStart = { x: mx - this.coords.offsetX, y: my - this.coords.offsetY };
    }

    // Update zoom box
    if (this._zoomBoxStart && !this._zoomBoxEnd) {
      this._updateZoomBox(e.clientX, e.clientY);
    }
  }

  _onMouseUp(e) {
    if (this._isPanning) {
      this._isPanning = false;
    }

    // Finish zoom box
    if (this._zoomBoxStart && this._zoomBoxEnd) {
      this._executeZoomBox();
      this._hideZoomBox();
      this._zoomBoxStart = null;
      this._zoomBoxEnd = null;
    }
  }

  _onDblClick(e) {
    // Zoom extents on double click
    if (window.cadApp) {
      window.cadApp.zoomExtents();
    }
  }

  _showZoomBox(mx, my) {
    this._zoomBoxEl = document.createElement('div');
    this._zoomBoxEl.className = 'zoom-box';
    this._zoomBoxEl.style.display = 'none';
    this.canvas.parentElement.appendChild(this._zoomBoxEl);
  }

  _updateZoomBox(cx, cy) {
    if (!this._zoomBoxEl || !this._zoomBoxStart) return;
    const rect = this.canvas.getBoundingClientRect();
    const x = Math.min(this._zoomBoxStart.x, cx) - rect.left;
    const y = Math.min(this._zoomBoxStart.y, cy) - rect.top;
    const w = Math.abs(cx - this._zoomBoxStart.x);
    const h = Math.abs(cy - this._zoomBoxStart.y);
    this._zoomBoxEl.style.display = 'block';
    this._zoomBoxEl.style.left = x + 'px';
    this._zoomBoxEl.style.top = y + 'px';
    this._zoomBoxEl.style.width = w + 'px';
    this._zoomBoxEl.style.height = h + 'px';
    this._zoomBoxEnd = { x: cx, y: cy };
  }

  _hideZoomBox() {
    if (this._zoomBoxEl) {
      this._zoomBoxEl.remove();
      this._zoomBoxEl = null;
    }
  }

  _executeZoomBox() {
    if (!this._zoomBoxStart || !this._zoomBoxEnd) return;
    const rect = this.canvas.getBoundingClientRect();

    // Convert to world coords
    const p1 = this.coords.screenToWorld(
      Math.min(this._zoomBoxStart.x, this._zoomBoxEnd.x),
      Math.min(this._zoomBoxStart.y, this._zoomBoxEnd.y)
    );
    const p2 = this.coords.screenToWorld(
      Math.max(this._zoomBoxStart.x, this._zoomBoxEnd.x),
      Math.max(this._zoomBoxStart.y, this._zoomBoxEnd.y)
    );

    // Set view to fit the box area
    const bw = p2.x - p1.x || 1;
    const bh = p2.y - p1.y || 1;
    const cw = rect.width, ch = rect.height;
    const padding = 20;

    this.coords.scale = Math.min(
      (cw - padding * 2) / bw,
      (ch - padding * 2) / bh
    );

    const cx = (p1.x + p2.x) / 2;
    const cy = (p1.y + p2.y) / 2;
    this.coords.originX = cx;
    this.coords.originY = cy;
    this.coords.offsetX = cw / 2;
    this.coords.offsetY = ch / 2;

    if (window.updateZoomDisplay) window.updateZoomDisplay();
  }
}

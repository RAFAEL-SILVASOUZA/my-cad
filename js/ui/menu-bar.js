// ===== Menu Bar UI =====
class MenuBar {
  constructor() {
    this._menuBar = document.getElementById('menu-bar');
    this._openMenu = null;
    this._bindEvents();
  }

  _bindEvents() {
    // Toggle dropdowns on click
    this._menuBar.querySelectorAll('.menu-title').forEach(title => {
      title.addEventListener('click', (e) => {
        e.stopPropagation();
        const menuItem = title.parentElement;
        if (this._openMenu && this._openMenu !== menuItem) {
          this._openMenu.classList.remove('open');
        }
        menuItem.classList.toggle('open');
        this._openMenu = menuItem.classList.contains('open') ? menuItem : null;
      });
    });

    // Handle menu entry clicks
    this._menuBar.querySelectorAll('.menu-entry').forEach(entry => {
      entry.addEventListener('click', (e) => {
        e.stopPropagation();
        const action = entry.dataset.action;
        this._closeAll();
        if (window.cadApp) window.cadApp.handleMenuAction(action);
      });
    });

    // Close menus on outside click
    document.addEventListener('click', () => this._closeAll());
  }

  _closeAll() {
    this._menuBar.querySelectorAll('.menu-item.open').forEach(m => m.classList.remove('open'));
    this._openMenu = null;
  }

  // Update menu checkmarks
  updateCheck(action, checked) {
    const entry = this._menuBar.querySelector(`[data-action="${action}"]`);
    if (entry) {
      const check = entry.querySelector('.menu-check');
      if (check) check.textContent = checked ? '✓' : ' ';
    }
  }
}

// ===== Theme Toggle =====
class ThemeToggle {
  constructor() {
    this._theme = Storage.loadTheme();
    this._apply(this._theme);
  }

  toggle() {
    this._theme = this._theme === 'dark' ? 'light' : 'dark';
    this._apply(this._theme);
    Storage.saveTheme(this._theme);
  }

  _apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    this._theme = theme;
  }

  get current() {
    return this._theme;
  }
}

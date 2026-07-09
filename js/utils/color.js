// ===== Color Utilities =====
const ColorUtil = {
  // Default colors by layer index
  layerColors: [
    '#FFFFFF', '#FF0000', '#00FF00', '#0000FF', '#FFFF00',
    '#00FFFF', '#FF00FF', '#FF8800', '#88FF00', '#0088FF',
    '#FF0088', '#8800FF', '#00FF88', '#FF4444', '#44FF44',
    '#4444FF', '#FFFF44', '#44FFFF', '#FF44FF', '#CCCCCC'
  ],

  // Get color for layer index
  getLayerColor(index) {
    return this.layerColors[index % this.layerColors.length];
  },

  // Hex to RGB
  hexToRgb(hex) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return { r, g, b };
  },

  // RGB to Hex
  rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
  },

  // Get theme-aware color
  getThemeColor(name) {
    const el = document.createElement('div');
    document.body.appendChild(el);
    const val = getComputedStyle(el).getPropertyValue(`--${name}`).trim() || '#FFFFFF';
    document.body.removeChild(el);
    return val;
  },

  // CSS var helper - gets computed value of a CSS variable
  cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
  }
};

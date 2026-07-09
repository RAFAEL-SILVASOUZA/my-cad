// ===== LocalStorage Utilities =====
const Storage = {
  // Save data to localStorage
  save(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch (e) {
      console.warn('Storage save failed:', e);
      return false;
    }
  },

  // Load data from localStorage
  load(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.warn('Storage load failed:', e);
      return null;
    }
  },

  // Remove from localStorage
  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.warn('Storage remove failed:', e);
    }
  },

  // Auto-save draft
  autoSave(scene) {
    this.save('mycad-autosave', {
      timestamp: Date.now(),
      scene: scene.serialize()
    });
  },

  // Load auto-saved draft
  loadAutoSave() {
    return this.load('mycad-autosave');
  },

  // Clear auto-save
  clearAutoSave() {
    this.remove('mycad-autosave');
  },

  // Save theme preference
  saveTheme(theme) {
    this.save('mycad-theme', theme);
  },

  // Load theme preference
  loadTheme() {
    return this.load('mycad-theme') || 'dark';
  }
};

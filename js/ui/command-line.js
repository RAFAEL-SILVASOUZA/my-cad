// ===== Command Line UI =====
class CommandLine {
  constructor() {
    this._container = document.getElementById('command-line-container');
    this._historyEl = document.getElementById('command-history');
    this._input = document.getElementById('command-input');
    this._history = [];
    this._historyIndex = -1;
    this._promptText = '';
    this._lastInput = '';

    this._bindEvents();
  }

  _bindEvents() {
    this._input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const cmd = this._input.value.trim();
        this._lastInput = cmd;
        this._history.push({ type: 'command', text: cmd });
        this._historyIndex = this._history.length;

        this._print('> ' + cmd, 'cmd-output');
        this._input.value = '';

        if (window.cadApp) window.cadApp.executeCommand(cmd);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (this._historyIndex > 0) {
          this._historyIndex--;
          this._input.value = this._history[this._historyIndex]?.text || '';
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (this._historyIndex < this._history.length - 1) {
          this._historyIndex++;
          this._input.value = this._history[this._historyIndex]?.text || '';
        } else {
          this._historyIndex = this._history.length;
          this._input.value = '';
        }
      } else if (e.key === 'Tab') {
        e.preventDefault();
        this._autocomplete();
      }
    });
  }

  output(text, className = '') {
    this._print(text, className);
  }

  prompt(text) {
    this._promptText = text;
    this._print(text);
    // Update the prompt label
    const promptEl = document.querySelector('.command-prompt');
    if (promptEl) promptEl.textContent = text + ' ';
  }

  clearPrompt() {
    const promptEl = document.querySelector('.command-prompt');
    if (promptEl) promptEl.textContent = 'Comando: ';
  }

  _print(text, className = '') {
    const div = document.createElement('div');
    div.className = 'cmd-line' + (className ? ' ' + className : '');
    div.textContent = text;
    this._historyEl.appendChild(div);
    this._historyEl.scrollTop = this._historyEl.scrollHeight;
  }

  getLastInput() {
    return this._lastInput;
  }

  _autocomplete() {
    const current = this._input.value.toLowerCase().trim();
    if (!current) return;

    const commands = ['linha', 'line', 'circulo', 'circle', 'retangulo', 'rectangle',
      'polilinha', 'polyline', 'arco', 'arc', 'poligono', 'polygon', 'texto', 'text',
      'desfazer', 'undo', 'refazer', 'redo', 'salvar', 'save', 'apagar', 'erase',
      'mover', 'move', 'rotacionar', 'rotate', 'espelhar', 'mirror', 'escalar', 'scale',
      'cota-h', 'cota-v', 'cota-a', 'zoom', 'pan', 'selecionar', 'select'];

    const match = commands.find(c => c.startsWith(current));
    if (match) this._input.value = match;
  }

  toggle() {
    this._container.classList.toggle('hidden');
  }

  isHidden() {
    return this._container.classList.contains('hidden');
  }
}

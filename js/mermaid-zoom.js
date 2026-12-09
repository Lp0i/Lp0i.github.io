(function () {
  var overlay = null;
  var stage = null;
  var canvas = null;
  var scaleLabel = null;

  var scale = 1;
  var translateX = 0;
  var translateY = 0;
  var minScale = 0.35;
  var maxScale = 5;

  var isDragging = false;
  var dragStartX = 0;
  var dragStartY = 0;
  var originX = 0;
  var originY = 0;

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function applyTransform() {
    if (!canvas) return;
    canvas.style.transform =
      'translate(' + translateX + 'px, ' + translateY + 'px) scale(' + scale + ')';
    if (scaleLabel) {
      scaleLabel.textContent = Math.round(scale * 100) + '%';
    }
  }

  function resetView() {
    scale = 1;
    translateX = 0;
    translateY = 0;
    applyTransform();
  }

  function closeModal() {
    if (!overlay) return;
    overlay.classList.remove('is-open');
    document.body.style.overflow = '';
    if (canvas) canvas.innerHTML = '';
  }

  function ensureModal() {
    if (overlay) return;

    overlay = document.createElement('div');
    overlay.className = 'mermaid-zoom-overlay';
    overlay.innerHTML =
      '<div class="mermaid-zoom-toolbar">' +
      '  <span class="mermaid-zoom-hint">滚轮缩放 · 拖拽平移 · 双击重置 · ESC 关闭</span>' +
      '  <button type="button" class="mermaid-zoom-btn" data-action="zoom-out">−</button>' +
      '  <span class="mermaid-zoom-scale">100%</span>' +
      '  <button type="button" class="mermaid-zoom-btn" data-action="zoom-in">+</button>' +
      '  <button type="button" class="mermaid-zoom-btn" data-action="reset">重置</button>' +
      '  <button type="button" class="mermaid-zoom-btn" data-action="close">关闭</button>' +
      '</div>' +
      '<div class="mermaid-zoom-stage">' +
      '  <div class="mermaid-zoom-canvas"></div>' +
      '</div>';

    document.body.appendChild(overlay);
    stage = overlay.querySelector('.mermaid-zoom-stage');
    canvas = overlay.querySelector('.mermaid-zoom-canvas');
    scaleLabel = overlay.querySelector('.mermaid-zoom-scale');

    overlay.querySelector('.mermaid-zoom-toolbar').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-action]');
      if (!btn) return;
      var action = btn.getAttribute('data-action');
      if (action === 'zoom-in') {
        scale = clamp(scale * 1.25, minScale, maxScale);
        applyTransform();
      } else if (action === 'zoom-out') {
        scale = clamp(scale / 1.25, minScale, maxScale);
        applyTransform();
      } else if (action === 'reset') {
        resetView();
      } else if (action === 'close') {
        closeModal();
      }
    });

    stage.addEventListener('click', function (e) {
      if (e.target === stage) {
        closeModal();
      }
    });

    stage.addEventListener('dblclick', function (e) {
      if (e.target.closest('.mermaid-zoom-canvas')) {
        if (Math.abs(scale - 1) < 0.05 && translateX === 0 && translateY === 0) {
          scale = 1.8;
          applyTransform();
        } else {
          resetView();
        }
      }
    });

    stage.addEventListener(
      'wheel',
      function (e) {
        e.preventDefault();
        var factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
        scale = clamp(scale * factor, minScale, maxScale);
        applyTransform();
      },
      { passive: false }
    );

    stage.addEventListener('mousedown', function (e) {
      if (e.button !== 0 || !e.target.closest('.mermaid-zoom-canvas')) return;
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      originX = translateX;
      originY = translateY;
      stage.classList.add('is-dragging');
    });

    window.addEventListener('mousemove', function (e) {
      if (!isDragging) return;
      translateX = originX + (e.clientX - dragStartX);
      translateY = originY + (e.clientY - dragStartY);
      applyTransform();
    });

    window.addEventListener('mouseup', function () {
      if (!isDragging) return;
      isDragging = false;
      if (stage) stage.classList.remove('is-dragging');
    });

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && overlay && overlay.classList.contains('is-open')) {
        closeModal();
      }
    });
  }

  function openModal(sourceSvg) {
    ensureModal();
    var cloned = sourceSvg.cloneNode(true);
    cloned.removeAttribute('style');

    var vb = sourceSvg.viewBox && sourceSvg.viewBox.baseVal;
    var naturalW = vb && vb.width ? vb.width : sourceSvg.getBoundingClientRect().width || 800;
    var naturalH = vb && vb.height ? vb.height : sourceSvg.getBoundingClientRect().height || 400;

    var maxW = Math.min(window.innerWidth * 0.88, Math.max(naturalW, 900));
    var maxH = window.innerHeight * 0.8;
    var fitRatio = Math.min(maxW / naturalW, maxH / naturalH, 2.2);
    var targetW = Math.max(360, Math.round(naturalW * fitRatio));
    var targetH = Math.max(180, Math.round(naturalH * fitRatio));

    cloned.setAttribute('width', String(targetW));
    cloned.setAttribute('height', String(targetH));

    canvas.innerHTML = '';
    canvas.appendChild(cloned);

    resetView();
    overlay.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  document.addEventListener('click', function (e) {
    var container = e.target.closest('.markdown-body .mermaid');
    if (!container) return;
    var svg = container.querySelector('svg');
    if (!svg) return;
    openModal(svg);
  });
})();

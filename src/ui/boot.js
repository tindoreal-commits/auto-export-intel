/* 启动：等图表、壳层与四个页面模块都注册完再渲染 */
(function () {
  'use strict';
  const UI = window.UI;
  if (!UI || typeof UI.start !== 'function') {
    document.getElementById('app').innerHTML = '<div class="boot-error">壳层未加载：请用 scripts/build_workbench.py 重新构建。</div>';
    return;
  }
  UI.start();
})();

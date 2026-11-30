/* ==========================================================================
 * 统一能力包构建路由桥接 (application-workbench.js)
 * 将原有的「业务应用独立搭建台 (chat.html?mode=app-builder)」收敛合并至统一的
 * 「FDE 顾问式组织能力包构建工坊」，彻底消除双套构建器认知割裂！
 * ========================================================================== */
(function () {
  'use strict';

  var D = window.DSH;
  if (!D) return;

  function isActive() {
    if (document.body.dataset.page !== 'chat') return false;
    var params = new URLSearchParams(window.location.search);
    return params.get('mode') === 'app-builder';
  }

  function mountUnifiedFdeBuilderIfNeeded() {
    if (!isActive()) return;
    var main = document.getElementById('main-content');
    if (main && window.DSH_AGENT_BUILDER && typeof window.DSH_AGENT_BUILDER.render === 'function') {
      main.innerHTML = window.DSH_AGENT_BUILDER.render();
      if (typeof window.DSH_AGENT_BUILDER.bind === 'function') {
        window.DSH_AGENT_BUILDER.bind();
      }
    }
  }

  window.DSH_APPLICATION_WORKBENCH = {
    isActive: isActive,
    getStorageKey: function () { return 'dsh-replica-fde-unified'; },
    handleSubmit: function (message) {
      if (window.DSH_ORG_V2) {
        window.DSH_ORG_V2.addSediment('构建沉淀', '在统一能力包工坊提交需求：' + message, 'FDE 共创');
      }
    },
    bind: mountUnifiedFdeBuilderIfNeeded
  };
}());

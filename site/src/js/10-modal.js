// 모달: <dialog> + showModal(). [data-modal-open="id"] 로 열고 [data-modal-close]·Esc·가림막 클릭으로 닫음.
// 닫히면 연 요소로 포커스가 돌아간다. 다른 스크립트에서는 Haru.openModal(id, 연요소) / Haru.closeModal(id).
var Haru = window.Haru;

function open(id, opener) {
  var dlg = document.getElementById(id);
  if (!dlg || typeof dlg.showModal !== 'function' || dlg.open) return null;
  dlg._opener = opener || document.activeElement;
  dlg.showModal();
  if (dlg._opener && dlg._opener.hasAttribute('aria-expanded')) dlg._opener.setAttribute('aria-expanded', 'true');
  return dlg;
}

function close(id) {
  var dlg = typeof id === 'string' ? document.getElementById(id) : id;
  if (dlg && dlg.open) dlg.close();
}

Haru.openModal = open;
Haru.closeModal = close;

Haru.ready(function () {
  var dialogs = Haru.$$('dialog');
  if (!dialogs.length) return;

  dialogs.forEach(function (dlg) {
    // 닫힐 때(Esc 포함) 연 요소로 포커스 복귀
    dlg.addEventListener('close', function () {
      var opener = dlg._opener;
      dlg._opener = null;
      if (opener && opener.hasAttribute('aria-expanded')) opener.setAttribute('aria-expanded', 'false');
      if (opener && document.contains(opener) && typeof opener.focus === 'function') opener.focus();
    });
    // 가림막 클릭: 안쪽 상자 밖(대화상자 자체)을 눌렀을 때
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) dlg.close();
    });
  });

  document.addEventListener('click', function (e) {
    var opener = e.target.closest('[data-modal-open]');
    if (opener) {
      if (opener.getAttribute('aria-disabled') === 'true' || opener.disabled) return;
      e.preventDefault();
      open(opener.getAttribute('data-modal-open'), opener);
      return;
    }
    var closer = e.target.closest('[data-modal-close]');
    if (closer) {
      var dlg = closer.closest('dialog');
      if (dlg) {
        e.preventDefault();
        dlg.close();
      }
    }
  });
});

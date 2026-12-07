// 헤더: 모바일 메뉴 열기(10-modal.js 의 모달 동작을 그대로 씀)
var Haru = window.Haru;

Haru.ready(function () {
  var btn = Haru.$('[data-menu-open]');
  var menu = document.getElementById('mobile-menu');
  if (btn && menu) {
    btn.addEventListener('click', function () {
      Haru.openModal('mobile-menu', btn);
    });
    // 1024px 이상으로 넓어지면 열린 메뉴를 닫음
    var wide = window.matchMedia('(min-width: 1024px)');
    if (wide.addEventListener) {
      wide.addEventListener('change', function () {
        if (wide.matches) Haru.closeModal(menu);
      });
    }
  }

  // 상품 목록 ?cat= 에 맞춘 현재 위치 표시는 첫 그림 전에 맞추려고 header.njk 끝의 인라인 스크립트가 맡는다.
});

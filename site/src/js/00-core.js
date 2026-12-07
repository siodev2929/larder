// 공통: no-js → js 클래스 전환, 다른 파일이 함께 쓰는 도구(window.Haru)
// 파일마다 build.mjs 가 즉시 실행 함수로 감싸므로, 파일 사이에 나눌 것은 window.Haru 에만 둔다.
var root = document.documentElement;
root.classList.remove('no-js');
root.classList.add('js');

var Haru = (window.Haru = window.Haru || {});

// 선택자 도우미
Haru.$ = function (sel, ctx) {
  return (ctx || document).querySelector(sel);
};
Haru.$$ = function (sel, ctx) {
  return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
};

// 12000 → "12,000원"
Haru.won = function (n) {
  return Number(n || 0).toLocaleString('ko-KR') + '원';
};

// DOM 이 준비되면 실행 (defer 라 대개 바로 실행)
Haru.ready = function (fn) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
  else fn();
};

// 스크린리더 알림: 화면에 안 보이는 aria-live 영역 하나에 글자를 넣음
Haru.announce = function (text) {
  var el = document.getElementById('larder-live');
  if (!el) {
    el = document.createElement('p');
    el.id = 'larder-live';
    el.className = 'sr-only';
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
  }
  el.textContent = '';
  window.setTimeout(function () {
    el.textContent = text;
  }, 50);
};

// 움직임 도우미: 시간·이징·움직임 크기는 tokens.css 변수에서 읽는다(동작 줄이기면 움직임 크기가 none 으로 바뀌어 있음).
// Haru.motion.ms('--dur-swap') → 180, Haru.motion.val('--ease-out') → 'cubic-bezier(...)'
// Haru.motion.ok() → Web Animations API 를 쓸 수 있는지(없으면 움직임 없이 바로 바꾼다)
Haru.motion = {
  val: function (name) {
    return getComputedStyle(root).getPropertyValue(name).trim();
  },
  ms: function (name) {
    var v = Haru.motion.val(name);
    var n = parseFloat(v) || 0;
    return /ms$/.test(v) ? n : n * 1000;
  },
  ok: function () {
    return typeof root.animate === 'function';
  },
};

// 헤더 장바구니 아이콘: 배지 숫자와 aria-label("장바구니 3")을 함께 바꾼다.
// pop 이 true 이고 숫자가 실제로 바뀌면 배지가 scale(1.25)→1 로 한 번(M4, 240ms). 동작 줄이기면 숫자만 바뀜.
Haru.setCartCount = function (n, pop) {
  Haru.$$('[data-cart-count]').forEach(function (el) {
    var changed = el.textContent !== String(n);
    el.textContent = String(n);
    if (!pop || !changed || !Haru.motion.ok()) return;
    var from = Haru.motion.val('--badge-from');
    if (!from || from === 'none') return;
    el.animate([{ transform: from }, { transform: 'none' }], {
      duration: Haru.motion.ms('--dur-panel'),
      easing: Haru.motion.val('--ease-out'),
    });
  });
  Haru.$$('[data-cart-label]').forEach(function (el) {
    el.setAttribute('aria-label', el.getAttribute('data-cart-label') + ' ' + n);
  });
};

// 사진 로딩(M9): 스크립트가 돌 때 아직 다 받지 못한 사진만 잠깐 숨겼다가 받으면 투명도로 나타낸다.
// 이미 받아 둔 사진(complete)은 손대지 않는다. 두 번째 카드 사진(장식, hover 교차)은 제외.
Haru.fadeInPhoto = function (img) {
  if (img.complete) return;
  img.classList.add('photo-fade', 'photo-loading');
  function done() {
    img.classList.remove('photo-loading');
    img.removeEventListener('load', done);
    img.removeEventListener('error', done);
  }
  img.addEventListener('load', done);
  img.addEventListener('error', done);
};

Haru.ready(function () {
  Haru.$$('img[src*="assets/photos/"]:not(.product-card__img--alt)').forEach(Haru.fadeInPhoto);
});

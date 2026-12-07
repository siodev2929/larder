// 상품 상세(product-*.html): 사진 바꾸기, 수량에 따른 합계, 장바구니 담기 모달, 640 미만 아래 줄 숨기기
// 가격·이름은 [data-product] 의 data-price / data-name 에서 읽는다.
// 사진 바꾸기(M7): 큰 사진이 180ms 교차 페이드(옛 사진을 위에 겹쳐 두고 새 사진이 받아지면 옛 사진을 투명하게).
// 담기(M4): 장바구니에 없던 줄(data-in-cart 에 없는 옵션)이면 헤더 배지 숫자 +1, 배지가 한 번 커졌다 돌아온다.
var Haru = window.Haru;

Haru.ready(function () {
  var root = Haru.$('[data-product]');
  if (!root) return;

  var price = Number(root.getAttribute('data-price')) || 0;
  var soldOut = root.hasAttribute('data-soldout');

  // 사진 바꾸기: 작은 사진 버튼을 누르면 큰 사진이 바뀐다
  var photo = document.getElementById('product-photo');
  var thumbs = Haru.$$('[data-thumb]', root);
  var ghost = null; // 교차 중인 옛 사진
  thumbs.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!photo || btn.getAttribute('aria-pressed') === 'true') return;
      crossfade();
      photo.classList.remove('photo-loading');
      photo.src = btn.getAttribute('data-src');
      photo.srcset = btn.getAttribute('data-srcset');
      photo.alt = btn.getAttribute('data-alt');
      thumbs.forEach(function (b) {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
    });
  });

  // 지금 보이는 사진을 복제해 위에 겹친 뒤, 새 사진이 받아지면 복제본을 투명하게 하고 지운다.
  // 연달아 누르면 앞의 복제본은 바로 지우고 새로 겹친다.
  function crossfade() {
    if (!Haru.motion.ok()) return;
    if (ghost) ghost.remove();
    var g = photo.cloneNode(false);
    g.removeAttribute('id');
    g.removeAttribute('fetchpriority');
    g.classList.remove('photo-fade', 'photo-loading');
    g.classList.add('product-gallery__img--ghost');
    g.alt = '';
    g.setAttribute('aria-hidden', 'true');
    photo.insertAdjacentElement('afterend', g);
    ghost = g;
    function go() {
      photo.removeEventListener('load', go);
      photo.removeEventListener('error', go);
      if (ghost !== g) return;
      var anim = g.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: Haru.motion.ms('--dur-swap'),
        easing: Haru.motion.val('--ease-out'),
        fill: 'forwards',
      });
      anim.onfinish = function () {
        g.remove();
        if (ghost === g) ghost = null;
      };
    }
    // src 를 바꾼 뒤 load 를 기다린다(이미 받아 둔 사진이면 다음 틀에서 complete)
    window.requestAnimationFrame(function () {
      if (photo.complete) go();
      else {
        photo.addEventListener('load', go);
        photo.addEventListener('error', go);
      }
    });
  }

  if (soldOut) {
    hideBarWhileVisible();
    return; // 품절: 담기·합계 없음
  }

  var qty = document.getElementById('product-qty');
  var option = document.getElementById('product-option');
  var total = document.getElementById('product-total');

  function currentQty() {
    var n = Math.round(Number(qty && qty.value));
    return isFinite(n) && n >= 1 ? Math.min(n, 99) : 1;
  }

  function updateTotal() {
    if (total) total.textContent = Haru.won(price * currentQty());
  }

  if (qty) {
    // 50-form.js 가 값을 1~99로 맞춘 뒤 change 를 보낸다. 직접 칠 때도 바로 반영.
    qty.addEventListener('change', updateTotal);
    qty.addEventListener('input', updateTotal);
  }
  updateTotal();

  // 장바구니 담기 → 모달에 옵션·수량을 적고 연다
  var addedOption = document.getElementById('cart-added-option');
  var addedQty = document.getElementById('cart-added-qty');
  var inCart = [];
  try {
    inCart = JSON.parse(root.getAttribute('data-in-cart') || '[]');
  } catch (err) {
    inCart = [];
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-add-cart]');
    if (!btn) return;
    if (qty) qty.value = String(currentQty());
    if (addedOption && option) addedOption.textContent = option.value;
    if (addedQty) addedQty.textContent = currentQty() + (addedQty.getAttribute('data-unit') || '');
    var dlg = Haru.openModal('cart-added', btn);
    // 새 줄이면 배지 숫자 +1 (같은 상품·옵션을 다시 담으면 수량만 늘어난다고 보고 숫자는 그대로)
    var key = option ? option.value : '';
    if (dlg && inCart.indexOf(key) === -1) {
      inCart.push(key);
      var badge = Haru.$('[data-cart-count]');
      Haru.setCartCount((Number(badge && badge.textContent) || 0) + 1, true);
    }
  });

  hideBarWhileVisible();

  // 640 미만: 본문의 담기 버튼이 화면에 보이는 동안 아래 줄을 숨김
  function hideBarWhileVisible() {
    var bar = document.getElementById('buy-bar');
    var actions = Haru.$('[data-buy-actions]', root);
    if (!bar || !actions || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        bar.classList.toggle('bottom-bar--hidden', en.isIntersecting);
      });
    }).observe(actions);
  }
});

// 장바구니(cart.html): 수량·선택·삭제에 따라 금액을 다시 계산하고, 전부 지우면 빈 상태로 바꾼다.
// 줄마다 data-price / data-name, 배송비 규칙은 [data-cart] 의 data-fee / data-free-over, 문구는 data-text-* 에서 읽는다.
// 줄 삭제(M12): 지운 줄이 투명도 0 으로(180ms) 사라진 뒤 빠지고, 합계는 그때 숫자만 바로 바뀐다. 사라지는 중인 줄은 계산·포커스에서 뺀다.
var Haru = window.Haru;

Haru.ready(function () {
  var cart = Haru.$('[data-cart]');
  if (!cart) return;

  var FEE = Number(cart.getAttribute('data-fee')) || 0;
  var FREE_OVER = Number(cart.getAttribute('data-free-over')) || 0;
  var text = {
    remain: cart.getAttribute('data-text-remain') || '',
    free: cart.getAttribute('data-text-free') || '',
    removed: cart.getAttribute('data-text-removed') || '',
    select: cart.getAttribute('data-text-select') || '',
  };

  var all = document.getElementById('cart-all');
  var removeSelected = Haru.$('[data-cart-remove-selected]', cart);
  var notice = document.getElementById('cart-ship-notice');
  var subtotalEl = document.getElementById('cart-subtotal');
  var feeEl = document.getElementById('cart-fee');
  var totalEl = document.getElementById('cart-total');
  var barTotal = document.getElementById('cart-bar-total');
  var selectMsg = document.getElementById('cart-select-msg');
  var orderBtns = Haru.$$('[data-cart-order]');
  var empty = document.getElementById('cart-empty');
  var bar = document.getElementById('cart-bar');
  var lastShipText = notice ? notice.textContent : '';

  // 줄 목록은 지울 때마다 다시 읽는다(사라지는 중인 줄은 뺀다)
  function rows() {
    return Haru.$$('[data-cart-item]:not([data-removing])', cart);
  }
  function buyable(li) {
    return !li.hasAttribute('data-soldout');
  }
  function checkOf(li) {
    return Haru.$('[data-cart-check]', li);
  }
  function qtyOf(li) {
    var input = Haru.$('.stepper__input', li);
    var n = Math.round(Number(input && input.value));
    return isFinite(n) && n >= 1 ? Math.min(n, 99) : 1;
  }
  function selected(li) {
    var c = checkOf(li);
    return buyable(li) && (!c || c.checked);
  }

  // 받침 있는 글자로 끝나면 "을", 아니면 "를" (한글이 아니면 "을(를)")
  function objectParticle(word) {
    var chars = String(word).replace(/[^가-힣A-Za-z0-9]+$/g, '');
    var last = chars.charAt(chars.length - 1);
    if (!last) return '을(를)';
    var code = last.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 ? '을' : '를';
    return '을(를)';
  }

  function recalc() {
    var list = rows();
    var subtotal = 0;
    var picked = 0;
    var pickable = 0;

    list.forEach(function (li) {
      if (!buyable(li)) return;
      pickable++;
      var line = Number(li.getAttribute('data-price')) * qtyOf(li);
      var amount = Haru.$('[data-line-total]', li);
      if (amount) amount.textContent = Haru.won(line);
      if (selected(li)) {
        picked++;
        subtotal += line;
      }
    });

    var fee = subtotal === 0 || subtotal >= FREE_OVER ? 0 : FEE;
    var total = subtotal + fee;
    if (subtotalEl) subtotalEl.textContent = Haru.won(subtotal);
    if (feeEl) feeEl.textContent = Haru.won(fee);
    if (totalEl) totalEl.textContent = Haru.won(total);
    if (barTotal) barTotal.textContent = Haru.won(total);

    // 무료 배송 안내: 글자가 바뀔 때만 고쳐서 같은 문장을 되풀이해 읽지 않게 함
    var ship = picked === 0 ? '' : subtotal >= FREE_OVER ? text.free : text.remain.replace('{amount}', Haru.won(FREE_OVER - subtotal));
    if (notice && ship !== lastShipText) {
      notice.textContent = ship;
      lastShipText = ship;
    }

    if (selectMsg) selectMsg.textContent = picked === 0 ? text.select : '';
    orderBtns.forEach(function (b) {
      b.disabled = picked === 0;
    });

    if (all) {
      all.disabled = pickable === 0;
      all.checked = pickable > 0 && picked === pickable;
      all.indeterminate = picked > 0 && picked < pickable;
    }
    if (removeSelected) removeSelected.disabled = picked === 0;

    setCartCount(list.length);
  }

  // 헤더 장바구니 아이콘: 배지 숫자와 aria-label("장바구니 3")을 함께 바꾼다(00-core.js)
  var setCartCount = Haru.setCartCount;

  // 줄 지우기: 먼저 투명도 0 으로 사라지게 한 뒤(fadeOut) 실제로 뺀다(finishRemove)
  function remove(targets, focusFrom) {
    targets = targets.filter(function (li) {
      return !li.hasAttribute('data-removing');
    });
    if (!targets.length) return;
    var list = rows();
    var anchorIndex = list.indexOf(focusFrom || targets[0]);
    targets.forEach(function (li) {
      li.setAttribute('data-removing', '');
    });
    fadeOut(targets, function () {
      finishRemove(targets, focusFrom, anchorIndex);
    });
  }

  function fadeOut(targets, done) {
    if (!Haru.motion.ok()) {
      done();
      return;
    }
    var left = targets.length;
    var opts = { duration: Haru.motion.ms('--dur-panel-out'), easing: Haru.motion.val('--ease-out'), fill: 'forwards' };
    targets.forEach(function (li) {
      var anim = li.animate([{ opacity: 1 }, { opacity: 0 }], opts);
      var fired = false;
      function one() {
        if (fired) return;
        fired = true;
        if (--left === 0) done();
      }
      anim.onfinish = one;
      anim.oncancel = one;
    });
  }

  // 지운 뒤 포커스: 다음 줄의 삭제 → 이전 줄의 삭제 → (다 지웠으면) 빈 상태 버튼
  function finishRemove(targets, focusFrom, anchorIndex) {
    var names = targets.map(function (li) {
      return li.getAttribute('data-name');
    });
    targets.forEach(function (li) {
      li.remove();
    });

    var left = rows();
    var label = names.join(', ');
    Haru.announce(text.removed.replace('{name}', label).replace('{을}', objectParticle(label)));

    if (!left.length) {
      // 다른 줄이 아직 사라지는 중이면 그 줄이 끝날 때 빈 상태로 바꾼다
      if (!Haru.$('[data-cart-item]', cart)) showEmpty();
      return;
    }
    recalc();

    var focusTarget;
    if (focusFrom) {
      // 한 줄 삭제: 같은 자리(다음 줄) 또는 마지막 줄의 삭제 버튼
      var next = left[Math.min(anchorIndex, left.length - 1)];
      focusTarget = Haru.$('[data-cart-remove]', next);
    } else {
      focusTarget = all && !all.disabled ? all : Haru.$('[data-cart-remove]', left[0]);
    }
    if (focusTarget) focusTarget.focus();
  }

  function showEmpty() {
    cart.hidden = true;
    if (bar) bar.hidden = true;
    setCartCount(0);
    if (empty) {
      empty.hidden = false;
      var btn = Haru.$('a, button', empty);
      if (btn) btn.focus();
    }
  }

  cart.addEventListener('change', function (e) {
    var t = e.target;
    if (t === all) {
      rows().forEach(function (li) {
        var c = checkOf(li);
        if (c && !c.disabled) c.checked = all.checked;
      });
    }
    recalc();
  });

  // 수량 칸에 직접 치는 동안에도 금액을 바로 보여 줌(맞추기는 50-form.js 가 change 때 함)
  cart.addEventListener('input', function (e) {
    if (e.target.classList.contains('stepper__input')) recalc();
  });

  cart.addEventListener('click', function (e) {
    var one = e.target.closest('[data-cart-remove]');
    if (one) {
      var li = one.closest('[data-cart-item]');
      if (li) remove([li], li);
      return;
    }
    if (e.target.closest('[data-cart-remove-selected]')) {
      remove(rows().filter(function (li) {
        var c = checkOf(li);
        return buyable(li) && c && c.checked;
      }), null);
    }
  });

  // 640 미만: 요약의 [주문하기]가 화면에 보이는 동안 아래 줄을 숨김
  var orderArea = Haru.$('[data-order-actions]', cart);
  if (bar && orderArea && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        bar.classList.toggle('bottom-bar--hidden', en.isIntersecting);
      });
    }).observe(orderArea);
  }

  recalc();
});

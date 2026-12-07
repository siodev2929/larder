// 상품 목록(index.html, 틀은 products.njk): 분류 필터, 정렬, ?cat= 으로 시작 분류, 결과 0개 빈 상태
// 카드에 붙은 data-category / data-price / data-added 만 읽는다(상품 이름·가격을 여기 적지 않음).
// 바꿀 때 움직임(M6): 목록·개수·빈 상태가 투명도 1→0(90ms) → 내용 교체 → 0→1 + translateY(6px)→0(180ms).
// 카드별 순차 등장 없음. 빠르게 연달아 바꾸면 앞 전환을 끊고 지금 보이는 투명도에서 다시 시작해 마지막 상태만 그린다.
var Haru = window.Haru;

Haru.ready(function () {
  var list = Haru.$('[data-product-list]');
  if (!list) return;

  var filter = document.getElementById('product-filter');
  var sort = document.getElementById('product-sort');
  var title = document.getElementById('products-title');
  var count = document.getElementById('products-count');
  var empty = document.getElementById('products-empty');
  var lead = document.getElementById('products-lead');
  var intros = {};
  try {
    intros = JSON.parse((document.getElementById('products-intros') || {}).textContent || '{}');
  } catch (err) {
    intros = {};
  }
  var allLabel = title ? title.getAttribute('data-all-label') : '';
  var unit = count ? count.getAttribute('data-unit') || '' : '';
  var docTitleRest = document.title.indexOf(' | ') > -1 ? document.title.slice(document.title.indexOf(' | ')) : '';
  var ALL = '전체';

  var items = Haru.$$(':scope > li', list).map(function (li) {
    var card = li.querySelector('[data-category]');
    return {
      li: li,
      index: Number(li.getAttribute('data-index')) || 0,
      category: card ? card.getAttribute('data-category') : '',
      price: card ? Number(card.getAttribute('data-price')) || 0 : 0,
      added: card ? card.getAttribute('data-added') || '' : '',
    };
  });

  var values = filter
    ? Haru.$$('[data-filter-value]', filter).map(function (b) {
        return b.getAttribute('data-filter-value');
      })
    : [];

  var state = { cat: ALL, sort: sort ? sort.value : 'new' };

  function compare(a, b) {
    if (state.sort === 'low' && a.price !== b.price) return a.price - b.price;
    if (state.sort === 'high' && a.price !== b.price) return b.price - a.price;
    if (state.sort !== 'new' && a.added !== b.added) return a.added < b.added ? 1 : -1;
    return a.index - b.index; // 신상품순 = 빌드 때 순서(addedAt 내림차순)
  }

  function syncUrl() {
    if (!window.history || !history.replaceState) return;
    var params = new URLSearchParams(location.search);
    if (state.cat === ALL) params.delete('cat');
    else params.set('cat', state.cat);
    var q = params.toString();
    history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash);
  }

  function syncHeader() {
    Haru.$$('[data-nav-key]').forEach(function (a) {
      if (a.getAttribute('data-nav-key') === state.cat) a.setAttribute('aria-current', 'page');
      else if (values.indexOf(a.getAttribute('data-nav-key')) > -1) a.removeAttribute('aria-current');
    });
  }

  function apply(announce) {
    var shown = 0;
    items
      .slice()
      .sort(compare)
      .forEach(function (it) {
        var on = state.cat === ALL || it.category === state.cat;
        it.li.hidden = !on;
        if (on) shown++;
        list.appendChild(it.li);
      });

    var label = state.cat === ALL ? allLabel : state.cat;
    if (title) title.textContent = label;
    if (lead && intros[label]) lead.textContent = intros[label];
    if (count) count.textContent = shown + unit;
    if (docTitleRest) document.title = label + docTitleRest;
    list.hidden = shown === 0;
    if (empty) empty.hidden = shown !== 0;
    syncUrl();
    syncHeader();
    if (announce) Haru.announce(label + ' ' + shown + unit);
  }

  // 목록 교체 전환. seq 로 마지막 요청만 apply 하고, 이전 애니메이션은 지금 투명도를 읽은 뒤 끊는다.
  var swapTargets = [list, count, empty].filter(Boolean);
  var running = [];
  var seq = 0;

  function stopRunning() {
    var now = swapTargets.map(function (el) {
      return Number(getComputedStyle(el).opacity);
    });
    running.forEach(function (a) {
      a.onfinish = null;
      a.cancel();
    });
    running = [];
    return now;
  }

  function swap() {
    var id = ++seq;
    if (!Haru.motion.ok()) {
      apply(true);
      return;
    }
    var from = stopRunning();
    var outMs = Haru.motion.ms('--dur-swap-out');
    var ease = Haru.motion.val('--ease-out');
    var left = swapTargets.length;
    swapTargets.forEach(function (el, i) {
      var a = el.animate([{ opacity: from[i] }, { opacity: 0 }], { duration: outMs * from[i], easing: ease, fill: 'forwards' });
      running.push(a);
      a.onfinish = function () {
        if (--left > 0 || id !== seq) return;
        apply(true);
        fadeIn(id);
      };
    });
  }

  function fadeIn(id) {
    stopRunning();
    if (id !== seq) return;
    var shift = Haru.motion.val('--swap-from') || 'none';
    var opts = { duration: Haru.motion.ms('--dur-swap'), easing: Haru.motion.val('--ease-out') };
    swapTargets.forEach(function (el) {
      var frames = el === count ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: shift }, { opacity: 1, transform: 'none' }];
      running.push(el.animate(frames, opts));
    });
  }

  if (filter) {
    filter.addEventListener('filter:change', function (e) {
      state.cat = e.detail.value;
      swap();
    });
  }
  if (sort) {
    sort.addEventListener('change', function () {
      state.sort = sort.value;
      swap();
    });
  }

  // 빈 상태의 [전체 상품 보기]: 새로 불러오지 않고 전체로 되돌림
  if (empty) {
    empty.addEventListener('click', function (e) {
      var reset = e.target.closest('[data-filter-reset]');
      if (!reset || !filter) return;
      e.preventDefault();
      Haru.setFilter(filter, ALL);
      var first = filter.querySelector('[data-filter-value]');
      if (first) first.focus();
    });
  }

  // 주소의 ?cat= 으로 시작 (없는 분류면 전체)
  var cat = new URLSearchParams(location.search).get('cat');
  if (cat && values.indexOf(cat) > -1) {
    state.cat = cat;
    if (filter) Haru.setFilter(filter, cat, true);
  }
  apply(false);
});

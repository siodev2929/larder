// 마이페이지 (mypage.html): 주문 내역 기간 필터.
// "오늘"은 브라우저 날짜가 아니라 목록의 data-today(data/demo.json 의 기준일)로 계산한다.
// 값: '1' | '3' | '6' (개월) | 'all'. 결과가 0건이면 빈 상태를 보인다.
var Haru = window.Haru;

Haru.ready(function () {
  var group = document.getElementById('order-filter');
  var list = document.getElementById('order-list');
  var emptyBox = document.getElementById('order-empty');
  if (!group || !list) return;

  function parse(s) {
    var p = String(s || '').split(/[-.]/).map(Number);
    return new Date(p[0], (p[1] || 1) - 1, p[2] || 1);
  }

  var today = parse(list.getAttribute('data-today'));

  // n 개월 전 같은 날 (말일 넘침은 그 달 말일로)
  function monthsAgo(n) {
    var d = new Date(today.getFullYear(), today.getMonth() - n, 1);
    var last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(today.getDate(), last));
    return d;
  }

  function apply(value) {
    var from = value === 'all' ? null : monthsAgo(Number(value));
    var shown = 0;
    Haru.$$('[data-date]', list).forEach(function (row) {
      var d = parse(row.getAttribute('data-date'));
      var on = !from || (d >= from && d <= today);
      row.hidden = !on;
      if (on) shown++;
    });
    list.hidden = shown === 0;
    if (emptyBox) {
      emptyBox.hidden = shown !== 0;
      if (shown === 0) Haru.announce(emptyBox.textContent.trim());
    }
  }

  group.addEventListener('filter:change', function (e) {
    apply(e.detail.value);
  });

  var pressed = Haru.$('[aria-pressed="true"]', group);
  apply(pressed ? pressed.getAttribute('data-filter-value') : 'all');
});

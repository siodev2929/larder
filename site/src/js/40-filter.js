// 분류 필터: [data-filter] 묶음 안의 [data-filter-value] 버튼. 누르면 그 버튼만 aria-pressed="true".
// 묶음에 "filter:change" 이벤트(detail.value)를 보낸다. 실제로 걸러 보이는 일은 각 화면 스크립트가 맡는다.
// 다른 스크립트에서 값 바꾸기: Haru.setFilter(묶음요소, 값) (이벤트도 보냄, 셋째 인자 true 면 안 보냄)
var Haru = window.Haru;

function setFilter(group, value, silent) {
  var found = false;
  Haru.$$('[data-filter-value]', group).forEach(function (b) {
    var on = b.getAttribute('data-filter-value') === value;
    if (on) found = true;
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  if (found && !silent) group.dispatchEvent(new CustomEvent('filter:change', { detail: { value: value } }));
  return found;
}

Haru.setFilter = setFilter;

Haru.ready(function () {
  Haru.$$('[data-filter]').forEach(function (group) {
    group.addEventListener('click', function (e) {
      var b = e.target.closest('[data-filter-value]');
      if (!b || !group.contains(b)) return;
      if (b.getAttribute('aria-pressed') === 'true') return;
      setFilter(group, b.getAttribute('data-filter-value'));
    });
  });
});

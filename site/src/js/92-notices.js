// 공지사항 목록 (notices.html, notices-2.html): 분류 필터.
// 표에는 13건 전부가 있고, 이 쪽에 속한 줄만 data-on-page="true" (나머지는 hidden).
// "전체"가 아니면 13건 전체에서 그 분류만 보이고 페이지 번호를 숨긴다. "전체"로 돌아오면 이 쪽 상태로.
var Haru = window.Haru;

Haru.ready(function () {
  var group = document.getElementById('notice-filter');
  var table = document.getElementById('notice-table');
  var pages = document.getElementById('notice-pages');
  if (!group || !table) return;

  var rows = Haru.$$('tbody tr', table);

  group.addEventListener('filter:change', function (e) {
    var value = e.detail.value;
    var all = value === '전체';
    rows.forEach(function (row) {
      row.hidden = all ? row.getAttribute('data-on-page') !== 'true' : row.getAttribute('data-category') !== value;
    });
    if (pages) pages.hidden = !all;
  });
});

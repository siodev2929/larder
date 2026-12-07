// 탭: [data-tabs] 묶음. 누르거나 좌우 화살표·Home·End 로 옮기면 바로 선택된다.
// 스크립트가 켜지면 선택되지 않은 묶음을 hidden 으로 숨긴다. 바뀔 때 묶음에 "tabs:change" 이벤트.
// 움직임(M10): 눌러서 바꾸면 새 묶음이 투명도 0→1(180ms). 방향키·Home·End 로 바꿀 때는 움직임 없이 바로.
var Haru = window.Haru;

Haru.ready(function () {
  Haru.$$('[data-tabs]').forEach(function (box) {
    var tabs = Haru.$$('[role="tab"]', box);
    if (!tabs.length) return;

    function select(tab, focus, fade) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (!panel) return;
        var show = on && panel.hidden;
        panel.hidden = !on;
        if (show && fade && Haru.motion.ok()) {
          panel.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: Haru.motion.ms('--dur-swap'),
            easing: Haru.motion.val('--ease-out'),
          });
        }
      });
      if (focus) tab.focus();
      box.dispatchEvent(new CustomEvent('tabs:change', { detail: { tab: tab } }));
    }

    var current =
      tabs.filter(function (t) {
        return t.getAttribute('aria-selected') === 'true';
      })[0] || tabs[0];
    select(current, false);

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function (e) {
        // 마우스·터치로 누른 것만 움직임(키보드 Enter·Space 의 click 은 detail 이 0)
        select(tab, false, e.detail > 0);
      });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
        else if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') next = tabs[0];
        else if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) {
          e.preventDefault();
          select(next, true);
        }
      });
    });
  });
});

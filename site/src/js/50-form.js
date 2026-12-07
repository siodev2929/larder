// 입력 도구: 수량(.stepper) 1~99 맞추기, 비밀번호 "보기"/"숨기기", 입력칸 오류·통과 표시 도우미
var Haru = window.Haru;

// 입력칸 상태: Haru.setFieldState(input, 'error' | 'ok' | null, 문구)
// 움직임(M11): 비어 있던 오류 문구가 새로 나타날 때만 투명도 0→1 + translateY(-2px)→0(180ms). 칸이 흔들리는 연출은 없다.
Haru.setFieldState = function (input, state, text) {
  var field = input.closest('.field');
  var msg = document.getElementById(input.id + '-msg');
  if (field) {
    field.classList.toggle('field--error', state === 'error');
    field.classList.toggle('field--ok', state === 'ok');
  }
  if (state === 'error') input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
  if (!msg) return;
  var wasEmpty = !msg.textContent;
  msg.textContent = state ? text || '' : '';
  if (state === 'error' && wasEmpty && msg.textContent && Haru.motion.ok()) {
    msg.animate([{ opacity: 0, transform: Haru.motion.val('--error-from') || 'none' }, { opacity: 1, transform: 'none' }], {
      duration: Haru.motion.ms('--dur-swap'),
      easing: Haru.motion.val('--ease-out'),
    });
  }
};

Haru.ready(function () {
  // 수량: 버튼으로 ±1, 직접 입력은 1~99로 맞춤. 값이 바뀌면 input 의 change 이벤트
  Haru.$$('[data-stepper]').forEach(function (box) {
    var input = Haru.$('.stepper__input', box);
    var minus = Haru.$('[data-step="-1"]', box);
    var plus = Haru.$('[data-step="1"]', box);
    if (!input) return;
    var min = Number(input.min) || 1;
    var max = Number(input.max) || 99;

    function set(v, fire) {
      v = Math.round(Number(v));
      if (!isFinite(v)) v = min;
      v = Math.min(max, Math.max(min, v));
      var changed = String(v) !== input.value;
      input.value = String(v);
      if (minus) minus.disabled = v <= min;
      if (plus) plus.disabled = v >= max;
      if (fire && changed) input.dispatchEvent(new Event('change', { bubbles: true }));
    }

    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-step]');
      if (!b || b.disabled) return;
      set(Number(input.value) + Number(b.getAttribute('data-step')), true);
      // 끝값에 닿아 버튼이 비활성되면 포커스를 입력칸으로 옮김
      if (b.disabled) input.focus();
    });
    input.addEventListener('change', function () {
      set(input.value, false);
    });
    set(input.value, false);
  });

  // 비밀번호 보기
  Haru.$$('[data-password-toggle]').forEach(function (btn) {
    var input = document.getElementById(btn.getAttribute('aria-controls'));
    if (!input) return;
    btn.addEventListener('click', function () {
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.setAttribute('aria-pressed', show ? 'true' : 'false');
      btn.textContent = show ? '숨기기' : '보기';
    });
  });
});

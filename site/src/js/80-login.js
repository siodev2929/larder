// 로그인 화면 (login.html): 제출할 때 검증, 비밀번호 재설정 모달, 비회원 주문 조회.
// 오류 문구는 칸 바로 아래 #칸id-msg (aria-describedby 로 이미 연결됨). 제출하면 첫 오류 칸으로 포커스.
// 값을 고치면 그 칸 오류는 바로 지운다. 통과하면 실제 제출 대신 데모 모달을 연다.
var Haru = window.Haru;

Haru.ready(function () {
  var loginForm = Haru.$('[data-login-form]');
  if (!loginForm) return;

  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function emailError(v) {
    if (!v) return '이메일을 입력해 주세요.';
    if (!EMAIL.test(v)) return '이메일 주소를 확인해 주세요.';
    return '';
  }

  // form: 폼 요소, rules: [{ input, check(value) → 오류 문구 또는 '' }], onPass(submitter)
  function setup(form, rules, onPass) {
    form.noValidate = true; // 스크립트가 있으면 브라우저 기본 말풍선 대신 칸 아래 문구로
    rules.forEach(function (r) {
      r.input.addEventListener('input', function () {
        if (r.input.getAttribute('aria-invalid') === 'true') Haru.setFieldState(r.input, null);
      });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      rules.forEach(function (r) {
        var msg = r.check(r.input.value.trim());
        Haru.setFieldState(r.input, msg ? 'error' : null, msg);
        if (msg && !first) first = r.input;
      });
      if (first) {
        first.focus();
        return;
      }
      onPass(e.submitter || Haru.$('[type="submit"]', form));
    });
  }

  // 로그인
  setup(
    loginForm,
    [
      { input: Haru.$('#login-email'), check: emailError },
      {
        input: Haru.$('#login-password'),
        check: function (v) {
          return v ? '' : '비밀번호를 입력해 주세요.';
        },
      },
    ],
    function (btn) {
      Haru.openModal('demo-modal', btn);
    }
  );

  // 비회원 주문 조회
  var guestForm = Haru.$('[data-guest-form]');
  if (guestForm) {
    var phone = Haru.$('#guest-phone');
    // 숫자만 남김 (붙여 넣은 하이픈·공백 정리)
    phone.addEventListener('input', function () {
      var digits = phone.value.replace(/\D/g, '');
      if (digits !== phone.value) phone.value = digits;
    });
    setup(
      guestForm,
      [
        {
          input: Haru.$('#guest-order'),
          check: function (v) {
            return v ? '' : '주문번호를 입력해 주세요.';
          },
        },
        {
          input: phone,
          check: function (v) {
            return /^01\d{8,9}$/.test(v) ? '' : '휴대전화 번호를 확인해 주세요.';
          },
        },
      ],
      function (btn) {
        Haru.openModal('demo-modal', btn);
      }
    );
  }

  // 비밀번호 재설정 모달: 통과하면 이 모달을 닫고 데모 모달을 연다(닫히면 "비밀번호 재설정" 버튼으로 포커스)
  var resetForm = Haru.$('[data-reset-form]');
  var resetModal = document.getElementById('reset-modal');
  if (resetForm && resetModal) {
    var resetEmail = Haru.$('#reset-email');
    setup(resetForm, [{ input: resetEmail, check: emailError }], function () {
      var opener = resetModal._opener;
      resetModal._opener = null; // 데모 모달이 열릴 때 포커스가 이리저리 튀지 않게
      Haru.closeModal(resetModal);
      Haru.openModal('demo-modal', opener);
    });
    // 다시 열면 이전 오류를 지운 깨끗한 상태로
    resetModal.addEventListener('close', function () {
      Haru.setFieldState(resetEmail, null);
    });
  }
});

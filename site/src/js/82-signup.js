// 회원가입 화면 (signup.html): 전체 동의 맞물림, 이메일 중복 확인(데모라 형식만 맞으면 통과), 칸별 검증.
// - 칸을 떠날 때(blur): 그 칸만 검증. 손대지 않은 빈 칸을 지나가기만 할 때는 오류를 띄우지 않는다.
// - 제출할 때: 전부 검증하고 첫 오류 칸(약관이면 동의하지 않은 첫 필수 항목)으로 포커스.
// - 값을 고치면 그 칸 오류는 바로 지운다. 통과하면 데모 모달.
var Haru = window.Haru;

Haru.ready(function () {
  var form = Haru.$('[data-signup-form]');
  if (!form) return;
  form.noValidate = true;

  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  // ---------- 약관 ----------
  var all = Haru.$('[data-agree-all]', form);
  var agrees = Haru.$$('[data-agree]', form);
  var required = Haru.$$('[data-agree-required]', form);
  var termsMsg = document.getElementById('terms-msg');

  function setTermsError(on) {
    termsMsg.textContent = on ? '필수 항목에 동의해 주세요.' : '';
    required.forEach(function (c) {
      if (on && !c.checked) c.setAttribute('aria-invalid', 'true');
      else c.removeAttribute('aria-invalid');
    });
  }

  function termsOk() {
    return required.every(function (c) {
      return c.checked;
    });
  }

  function syncAll() {
    all.checked = agrees.every(function (c) {
      return c.checked;
    });
  }

  all.addEventListener('change', function () {
    agrees.forEach(function (c) {
      c.checked = all.checked;
    });
    if (termsMsg.textContent) setTermsError(!termsOk());
  });
  agrees.forEach(function (c) {
    c.addEventListener('change', function () {
      syncAll();
      if (termsMsg.textContent) setTermsError(!termsOk());
    });
  });
  syncAll();

  // ---------- 입력칸 ----------
  var email = Haru.$('#signup-email');
  var pw = Haru.$('#signup-password');
  var pw2 = Haru.$('#signup-password2');
  var name = Haru.$('#signup-name');
  var phone = Haru.$('#signup-phone');
  var checkBtn = Haru.$('[data-email-check]', form);
  var checkedEmail = null; // 중복 확인을 마친 이메일 값

  function emailFormat(v) {
    if (!v) return '이메일을 입력해 주세요.';
    if (!EMAIL.test(v)) return '이메일 주소를 확인해 주세요.';
    return '';
  }

  // 칸마다 검증. final 이 true(제출)면 중복 확인 여부까지 본다.
  var rules = [
    {
      input: email,
      check: function (v, final) {
        var msg = emailFormat(v);
        if (msg) return msg;
        if (final && checkedEmail !== v) return '이메일 중복 확인을 해 주세요.';
        return '';
      },
    },
    {
      input: pw,
      check: function (v) {
        if (!v) return '비밀번호를 입력해 주세요.';
        if (v.length < 8 || !/[A-Za-z]/.test(v) || !/\d/.test(v)) return '8자 이상, 영문과 숫자를 함께 써 주세요.';
        return '';
      },
    },
    {
      input: pw2,
      check: function (v) {
        if (!v) return '비밀번호를 한 번 더 입력해 주세요.';
        return v === pw.value ? '' : '비밀번호가 서로 다릅니다.';
      },
    },
    {
      input: name,
      check: function (v) {
        return v ? '' : '이름을 입력해 주세요.';
      },
    },
    {
      input: phone,
      check: function (v) {
        return /^01\d{8,9}$/.test(v) ? '' : '휴대전화 번호를 확인해 주세요.';
      },
    },
  ];

  // 비밀번호는 앞뒤 공백도 값이므로 다듬지 않는다
  function valueOf(input) {
    return input.type === 'password' || input === pw || input === pw2 ? input.value : input.value.trim();
  }

  function run(rule, final) {
    var msg = rule.check(valueOf(rule.input), final);
    if (msg) Haru.setFieldState(rule.input, 'error', msg);
    else if (rule.input === email && checkedEmail === valueOf(email)) Haru.setFieldState(email, 'ok', '사용할 수 있는 이메일입니다.');
    else Haru.setFieldState(rule.input, null);
    return msg;
  }

  rules.forEach(function (rule) {
    var input = rule.input;
    input.addEventListener('input', function () {
      input._dirty = true;
      if (input === email) checkedEmail = null; // 이메일을 바꾸면 중복 확인을 다시
      if (input.getAttribute('aria-invalid') === 'true' || input.closest('.field--ok')) Haru.setFieldState(input, null);
    });
    input.addEventListener('blur', function () {
      if (!input._dirty && !input.value) return;
      run(rule, false);
      // 비밀번호를 바꾼 뒤에는 이미 적힌 확인 칸도 다시 본다
      if (input === pw && pw2.value) run(rules[2], false);
    });
  });

  // 휴대전화: 숫자만 남김 (붙여 넣은 하이픈·공백 정리)
  phone.addEventListener('input', function () {
    var digits = phone.value.replace(/\D/g, '');
    if (digits !== phone.value) phone.value = digits;
  });

  // 중복 확인: 형식이 맞으면 통과 문구(데모라 항상 사용 가능), 틀리면 오류
  if (checkBtn) {
    checkBtn.addEventListener('click', function () {
      var v = valueOf(email);
      var msg = emailFormat(v);
      if (msg) {
        Haru.setFieldState(email, 'error', msg);
        email.focus();
        return;
      }
      checkedEmail = v;
      Haru.setFieldState(email, 'ok', '사용할 수 있는 이메일입니다.');
    });
  }

  // ---------- 제출 ----------
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var first = null;
    var termsBad = !termsOk();
    setTermsError(termsBad);
    if (termsBad) {
      first = required.filter(function (c) {
        return !c.checked;
      })[0];
    }
    rules.forEach(function (rule) {
      if (run(rule, true) && !first) first = rule.input;
    });
    if (first) {
      first.focus();
      return;
    }
    Haru.openModal('demo-modal', e.submitter || Haru.$('[type="submit"]', form));
  });
});

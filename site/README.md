# 라더(LARDER) 퍼블리싱 세트

Nunjucks 틀을 정적 HTML/CSS로 만든다. 기준 문서(설계서)는 작업용이라 저장소에는 넣지 않았다. 아래에서 "설계서 N절"이라고 적은 곳은 그 문서를 가리킨다.

```
npm install
npm run build   # dist/ 만들기
npm run dev     # 빌드 + http://localhost:3240 + 파일이 바뀌면 다시 빌드
npm run check   # html-validate 로 dist/*.html 검사 (오류 0 이어야 함)
```

## 화면 추가

`src/pages/이름.njk` 를 만들면 `dist/이름.html` 이 나온다. `_` 로 시작하는 파일은 건너뛴다. 다른 이름으로 내려면 맨 위 front-matter 에 `output: 파일.html` 을 적는다. 상품 목록 `products.njk` 가 이렇게 `index.html`(사이트 첫 화면)로 나온다.

```njk
{% extends "layouts/base.njk" %}      {# 쇼핑몰 화면. 컴포넌트 가이드 같은 문서는 layouts/doc.njk #}
{% set title = "장바구니" %}           {# <title>장바구니 | LARDER</title> (title 은 한글 그대로, h1 은 영문 CART) #}
{% set nav = "cart" %}                 {# 헤더 현재 위치: 전체 | 분류 이름 | notices | login | mypage | cart #}
{% set bodyClass = "has-bottom-bar" %} {# 640 미만 아래 붙는 줄이 있는 화면만 #}
{% block content %} ... {% endblock %}
{% block after %} 화면 전용 모달 {% endblock %}
```

- `src/data/*.json` 은 파일 이름 그대로 전역 변수(`products`, `notices`, `site` …). 새 json 을 넣으면 바로 쓸 수 있다.
- 가게 이름은 두 가지: `site.name`(워드마크·`<title>`용 `LARDER`), `site.nameText`(문장 속 `라더`). 문장에 넣을 때는 받침 없는 이름이라 "라더는/가/를"으로 쓴다.
- `credits` 는 `../photos/credits.json`(없으면 빈 배열), `tokens` 는 `tokens.css` 에서 읽은 값, `build.date` 는 빌드한 날.
- 필터: `won`(12000 → 12,000원), `num`(12,000), `dotdate`(2026-11-20 → 2026.11.20), `photo`(파일 → assets/photos/파일), `photo600`(→ -600.jpg), `findBy(키, 값)`, `whereEq(키, 값)`, `whereNot(키, 값)`, `attrs`(객체 → HTML 속성).
- 배열에 넣기: Nunjucks 에는 쉼표 연산자가 없으니 `{% set _ = list.push(x) %}` 로 쓴다.

## 틀 하나로 여러 장 만들기 (front-matter)

`.njk` 맨 위 `---` 사이에 적는다.

```njk
---
each: products
as: product
output: product-{id}.html
---
{% extends "layouts/base.njk" %}
{% set title = product.name %}
```

- `each` 데이터 경로(점 표기 가능), `as` 틀 안에서 부를 이름(기본 `item`), `output` 파일 이름(`{필드}` 에 그 건의 값).
- 틀 안에서 `loopInfo = { index, first, last, prev, next, total }` 을 쓸 수 있다(공지 이전 글·다음 글).

쪽 나누기:

```njk
---
paginate: notices
perPage: 10
output: notices.html
outputPaged: notices-{n}.html
---
```

- 틀 안에서 `pagination = { items, all, page, pageCount, perPage, total, pages:[{ n, href, current }], prev, next }`.
- `{{ pageNav(pagination) }}` 매크로에 그대로 넘기면 페이지 번호가 나온다.
- 데이터 순서는 json 순서 그대로다. 최신순이 필요하면 json 을 그 순서로 둔다(notices.json 은 최신순).

## CSS 파일 추가

`src/css/` 아래를 이 순서로 합쳐 `dist/css/style.css` 한 파일로 만든다. 덩어리마다 원본 파일 이름이 주석으로 남는다.

1. 글꼴(@fontsource, 400·500·600, 글자 범위별 woff2) + 치수를 맞춘 대체 글꼴 `IBM Plex Sans KR Fallback`(Apple SD Gothic Neo, `build.mjs` 의 `fallbackFontCss`). 헤더 글자(워드마크·분류 메뉴·NOTICE)가 든 woff2 는 `<head>` 에서 미리 받는다(최대 6개, `pickPreloadFonts`). 헤더 메뉴 글자를 바꾸면 빌드가 다시 고른다.
2. `tokens.css` → `base.css` → `layout.css`
3. `components/*.css` (이름순)
4. `pages/*.css` (이름순) ← 화면 전용 CSS 는 여기에 `화면이름.css` 로 추가

색·간격·글자 크기는 `tokens.css` 변수만 쓴다. 모서리 0, 그림자·그라데이션 없음.

## 움직임

설계서 14절(M1~M12)에 적힌 것만 넣는다: 방금 한 일에 대한 대답(눌림, 배지, 오류 문구)과 화면이 바뀐 걸 알리는 일(모달, 메뉴, 접이식, 목록·사진·탭 교체, 화면 사이 교차)뿐이고 스크롤 등장·순차 등장·시차·바운스는 없다. 시간·이징·움직임 크기는 `tokens.css` 의 `--ease-*` `--dur-*` `--press-scale*` `--*-from` 만 쓰고(JS 는 `Haru.motion.ms('--dur-swap')` / `Haru.motion.val('--ease-out')` 로 읽음), `transition` 에는 속성을 적는다(`all` 금지, `ease-in` 금지). 움직이는 속성은 `transform`·`opacity` 만(접이식 높이만 예외), 닫힘은 열림보다 빠르게. hover 규칙은 전부 `@media (hover: hover) and (pointer: fine)` 안에 두고, 키보드로 한 동작(Tab, 방향키로 탭 바꾸기, Esc)에는 움직임을 붙이지 않는다. 동작 줄이기(`prefers-reduced-motion: reduce`)에서는 `tokens.css` 가 움직임 크기 토큰을 `none`·`1` 로 바꿔 자리 이동·크기 변화만 빠지고 투명도·색 전환은 남는다(화면 사이 교차는 꺼짐). `<dialog>` 의 열고 닫힘은 `@starting-style` + `transition-behavior: allow-discrete`(overlay·display)라 지원하지 않는 브라우저에서는 즉시 열리고 닫힌다. 처음부터 숨겨 두고 스크립트로 보이게 하지 않는다: 사진 페이드(M9)도 스크립트가 돌 때 아직 받지 못한 사진에만 `.photo-loading` 을 붙인다.

## JS 파일 추가

`src/js/*.js` 를 이름순으로 합쳐 `dist/js/shop.js` 한 파일로 만든다. 파일마다 즉시 실행 함수로 감싸지므로 파일 사이에 변수가 새지 않는다. 나눠 쓸 것은 `window.Haru` 에만 둔다.

- 00~50 은 공통(이미 있음): `00-core`(no-js→js, `Haru.$ / $$ / won / ready / announce / motion / setCartCount / fadeInPhoto`), `10-modal`(`Haru.openModal / closeModal`), `20-nav`(모바일 메뉴, `?cat=` 현재 위치), `30-tabs`, `40-filter`(`filter:change` 이벤트, `Haru.setFilter`), `50-form`(수량 1~99, 비밀번호 보기, `Haru.setFieldState`)
- 화면 스크립트는 60 이후 번호로: 예 `60-products.js`, `62-product.js`, `70-cart.js`, `80-login.js`, `82-signup.js`, `90-mypage.js`, `92-notices.js`
- 각 파일은 맨 앞에서 자기 화면 요소가 있는지 보고, 없으면 바로 끝낸다.
- 스크립트가 꺼져도 내용이 다 보여야 한다. 스크립트가 있어야만 쓰는 요소에는 `js-only` 클래스(없을 때 숨김).

## 매크로 (`src/components/`, 파일 하나에 컴포넌트 하나)

```njk
{% from "components/button.njk" import button %}        {{ button('장바구니 담기', { variant: 'line' }) }}
{% from "components/field.njk" import field %}          {{ field({ id: 'email', label: '이메일', type: 'email', autocomplete: 'email', inputmode: 'email' }) }}
{% from "components/select.njk" import select %}        {{ select({ id: 'sort', label: '정렬', labelHidden: true, options: ['신상품순', '낮은 가격순'] }) }}
{% from "components/check.njk" import check %}          {{ check({ id: 'keep', label: '로그인 상태 유지' }) }}
{% from "components/stepper.njk" import stepper %}      {{ stepper({ id: 'qty' }) }}
{% from "components/product-card.njk" import productCard %} {{ productCard(product) }}
{% from "components/badge.njk" import badge %}          {{ badge('배송 중') }} / {{ badge('NEW', 'solid', 'en') }}
{% from "components/tabs.njk" import tabs, tabPanel %}  {% call tabs('detail', '상품 정보', items) %}{% call tabPanel('detail', items[0]) %}…{% endcall %}{% endcall %}
{% from "components/filter.njk" import filter %}        {{ filter('분류', ['전체', '그릇'], '전체', { id: 'product-filter' }) }}
{% from "components/pagination.njk" import pageNav %} {{ pageNav(pagination) }}
{% from "components/modal.njk" import modal %}          {% call modal('cart-added', '장바구니에 담았습니다', actions) %}…{% endcall %}
{% from "components/table.njk" import table %}          {{ table({ caption: '공지사항', head: ['분류', '제목', '날짜'], rows: rows, stack: true }) }}
{% from "components/notice-bar.njk" import noticeBar %} {{ noticeBar('배송비 무료입니다.', { live: true }) }}
{% from "components/empty.njk" import empty %}          {{ empty('장바구니가 비어 있습니다.', { label: '상품 보러 가기', href: 'index.html' }) }}
{% from "components/breadcrumb.njk" import breadcrumb %} {{ breadcrumb([{ label: '상품', href: 'index.html' }, { label: '그릇' }]) }}
{% from "components/desc-list.njk" import descList %}   {{ descList([{ term: '크기', desc: product.size }]) }}
{% from "components/bottom-bar.njk" import bottomBar %} {% call bottomBar({ price: product.price | won }) %}…{% endcall %}
{% from "components/icon.njk" import icon %}            {{ icon('close') }} / {{ icon('cart', 'icon--thin') }}
{% from "components/announce-bar.njk" import announceBar %} {{ announceBar(site.announce) }}   (헤더 partial 이 이미 부름)
{% from "components/disclosure.njk" import disclosure %} {% call disclosure('배송 안내') %}…{% endcall %}
영문 이름표: <span class="en">SOLD OUT</span> (--text-sm, 자간 0.04em, 굵기 500) · 버튼은 {{ button('SOLD OUT', { disabled: true, cls: 'btn--en' }) }} · 영문 화면 제목은 <h1 class="title-en">NOTICE</h1>
아이콘 버튼은 매크로 없이 클래스만: <a class="icon-btn" href="cart.html" aria-label="장바구니 3">{{ icon('cart', 'icon--thin') }}<span class="icon-btn__count" aria-hidden="true">3</span></a>
```

옵션 전체는 각 매크로 파일 맨 위 주석에 있다.

헤더(`partials/header.njk`): 가운데는 상품 분류만(`전체` · 분류 4개, `전체`는 `index.html`이고 `?cat=` 이 없을 때 현재), 오른쪽은 `NOTICE` 글자 링크(1024 이상) → 계정 아이콘 → 장바구니 아이콘. 1024 미만 메뉴는 `SHOP` 묶음(분류 5개)과 선 아래 `NOTICE` · `LOGIN`(로그인한 화면은 `LOGOUT`) · `MY PAGE`. 스크립트가 없으면 1024 미만 헤더 아래 링크 줄에 분류 5개, 세로선 뒤 `NOTICE`.

표기: 시스템 이름표는 영문 대문자(`NEW` `SOLD OUT` `NOTICE` `LOGIN` `LOGOUT` `MY PAGE` `CART`, 해당 화면 h1 포함), 문장·상품·분류 이름·`<title>`·aria-label·폼 이름표·버튼(SOLD OUT 제외)·공지 분류 배지는 한글. 모달은 아무 요소에 `data-modal-open="모달id"` 를 붙이면 열린다. 데모 모달 id 는 `demo-modal`(모든 쇼핑몰 화면에 들어 있음).

## 사진

빌드 때 `../photos/p*.jpg`(1200×1500)를 `dist/assets/photos/` 로 복사하고 `sips` 로 600×750 판(`-600.jpg`)을 만든다. 이미 있고 원본보다 새것이면 건너뛴다. 사진이 없어도 빌드는 된다. 시험할 때는 `PHOTOS_DIR=다른폴더 npm run build`.

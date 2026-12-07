# LARDER — 리빙 편집숍 퍼블리싱 세트

그릇, 천, 나무 도구를 파는 온라인 편집숍을 가정하고 만든 쇼핑몰 화면 묶음입니다. **가상의 가게**이고 상호·주소·전화번호·가격은 모두 예시입니다. 주문·결제·로그인·회원가입은 실제로 처리되지 않습니다.

**사이트 보기: https://larder-six-gamma.vercel.app** (첫 화면은 화면 목록입니다. [상품 목록 바로 가기](https://larder-six-gamma.vercel.app/products.html))

![상품 목록](docs/products-1280.jpg)

## 무엇을 만들었나

개발팀이 받아서 바로 붙일 수 있는 정적 HTML/CSS/JS입니다. 화면 틀 8종에 상태 화면과 가이드를 더해 결과물은 HTML 36장입니다.

| 화면 | 파일 |
|---|---|
| 상품 목록 (분류·정렬) | `products.html` |
| 상품 상세 12종 (품절 상태 포함) | `product-p01.html` … |
| 장바구니, 빈 장바구니 | `cart.html`, `cart-empty.html` |
| 로그인, 회원가입 | `login.html`, `signup.html` |
| 마이페이지 (주문 내역) | `mypage.html` |
| 공지사항 목록·상세 13건 | `notices.html`, `notice-1.html` … |
| 화면 목록, 컴포넌트 가이드, 사진 출처 | `index.html`, `guide.html`, `credits.html` |

| 상품 상세 | 장바구니 |
|---|---|
| ![상품 상세](docs/product-1280.jpg) | ![장바구니](docs/cart-1280.jpg) |

| 모바일 목록 | 모바일 상세 | 컴포넌트 가이드 |
|---|---|---|
| <img src="docs/products-375.jpg" width="220" alt="모바일 상품 목록"> | <img src="docs/product-375.jpg" width="220" alt="모바일 상품 상세"> | ![컴포넌트 가이드](docs/guide-1280.jpg) |

## 신경 쓴 것

- **손님이 하러 오는 일 기준.** 상품 이름 아래에 크기를 항상 적고, 배송비·출고·교환 안내를 상세 화면에서 바로 펼쳐 볼 수 있게 했습니다. 후기·별점처럼 지어낸 수치는 넣지 않았습니다.
- **메뉴 위계.** 가운데 메뉴는 상품 분류만, 공지는 오른쪽 보조 링크로 나눴습니다.
- **한 틀 + 데이터.** 상품 12종과 공지 13건은 JSON 한 파일씩이고, 화면은 Nunjucks 틀 하나에서 만들어집니다. 헤더·푸터·카드·폼 칸·모달은 매크로로 나눴습니다.
- **토큰.** 색·글자 크기·간격·움직임 시간은 `tokens.css` 변수로만 씁니다. 가이드 화면의 표가 이 파일에서 값을 읽습니다.
- **움직임은 필요한 만큼.** 눌림, 모달·메뉴·접이식 열고 닫기, 담기 배지, 목록·사진 교체, 화면 사이 교차 페이드까지만 넣었습니다. 스크롤 연출은 없습니다. 동작 줄이기를 켜면 자리 이동과 크기 변화가 빠집니다.
- **접근성.** 본문 건너뛰기, 키보드 포커스 표시, 칸별 오류 안내, 글자 대비 4.5:1 이상, 터치 영역 44px 이상. `html-validate` 오류 0.
- **스크립트가 꺼져도** 내용과 메뉴가 모두 보입니다.
- **글꼴 깜빡임 방지.** 헤더에 쓰는 글꼴 파일만 미리 받고, 대체 글꼴의 치수를 맞춰 글꼴이 늦게 와도 메뉴가 움직이지 않습니다.

## 사용 기술

- Nunjucks → 정적 HTML. 프레임워크 없이 CSS와 JS를 직접 작성했습니다.
- 서체: IBM Plex Sans KR (글자 범위별 woff2).
- 반응형: 375 / 768 / 1280 폭에서 확인.
- 가상 업체라 검색 수집은 막아 두었습니다(`noindex`).

| 폴더 | 내용 |
|---|---|
| `site/src/pages`, `partials`, `components` | 화면 틀, 공통 영역, 매크로 |
| `site/src/data` | 가게 정보, 상품, 공지, 주문, 장바구니 |
| `site/src/css`, `site/src/js` | 토큰·컴포넌트·화면별 스타일, 스크립트 |
| `photos` | 상품 사진과 출처(`credits.json`) |

코드 규칙은 [site/README.md](site/README.md)에 있습니다.

## 실행

```bash
cd site && npm install
```

```bash
npm run build && node serve.mjs
```

http://localhost:3240/index.html 에서 모든 화면으로 갈 수 있습니다. 빌드는 사진 크기를 줄일 때 macOS의 `sips`를 씁니다.

## 제작

- 기간: 2026년 12월 6일 ~ 7일
- 사진: Wikimedia Commons의 자유 이용 사진(CC0, 퍼블릭 도메인, CC BY, CC BY-SA)을 잘라 내고 배경과 색을 고쳐 썼습니다. 작가와 라이선스는 `credits.html`과 `photos/credits.json`에 적었습니다.

# 네이버 리뷰 서버 (Cloudflare Worker)

Find맛집이 네이버 지역검색을 "블로그·카페 리뷰 많은 순"으로 쓰기 위한 작은 중간 서버입니다.
네이버 Client Secret은 이 서버의 비밀 변수에만 저장되고, 앱 코드나 이 저장소에는 들어가지 않습니다.

## 1. 네이버 API 키 받기
1. https://developers.naver.com → 로그인 → Application → 애플리케이션 등록
2. 사용 API: **검색**
3. 환경 추가: **WEB 설정** → 웹 서비스 URL `https://koo901901-cmd.github.io`
4. 등록 후 **Client ID**, **Client Secret** 확인

## 2. Cloudflare Worker 만들기
1. https://dash.cloudflare.com 가입/로그인 (무료)
2. **Workers & Pages → Create → Create Worker** → 이름 `findmatjip-naver` → Deploy
3. **Edit code** → 기존 코드를 지우고 `worker.js` 내용을 붙여넣기 → **Deploy**
4. Worker 화면 **Settings → Variables and Secrets → Add**
   - `NAVER_ID` (Type: Secret) = Client ID
   - `NAVER_SECRET` (Type: Secret) = Client Secret
5. Worker 주소 확인: `https://findmatjip-naver.<내계정>.workers.dev`

## 3. 앱에 연결
Find맛집 설정(톱니바퀴) → **네이버 리뷰 서버 주소**에 Worker 주소를 넣고 저장.
(`index.html`의 `NAVER_API_DEFAULT`에 넣으면 모든 폰에서 설정 없이 동작합니다.)

## 동작
- 현재 동과 반경 안 주변 동을 찾아 "OO동 맛집" 등으로 최대 20번 검색 (검색당 5곳, sort=comment)
- 반경 밖 가게는 빼고, 여러 검색에서 높은 순위로 나온 가게를 위로 정렬
- 같은 검색어는 Worker에서 6시간 저장해 빠르게 응답하고 네이버 호출 횟수를 아낌 (하루 25,000회 무료)
- 네이버 리뷰 수 숫자 자체는 네이버가 제공하지 않아 순위만 표시

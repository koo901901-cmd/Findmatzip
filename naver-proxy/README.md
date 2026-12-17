# 네이버 리뷰 서버 (Cloudflare Worker)

Find맛집이 네이버 지역검색을 "블로그·카페 리뷰 많은 순"으로 쓰기 위한 작은 중간 서버입니다.
네이버 Client Secret은 이 서버의 비밀 변수에만 저장되고, 앱 코드나 이 저장소에는 들어가지 않습니다.

## 1. 네이버 API 키 받기 (NAVER API HUB)
네이버 개발자센터는 2026-07-31부터 검색 API 신규 발급을 종료했습니다. 새 키는 네이버클라우드의 NAVER API HUB에서 받습니다.
1. https://www.ncloud.com 가입/로그인 → 콘솔에서 **NAVER API HUB** 서비스 찾기
2. 검색 API(지역 검색)를 이용 신청
3. API 키(애플리케이션) 생성 → **Key ID**와 **Key** 확인

## 2. Cloudflare Worker 만들기
1. https://dash.cloudflare.com 가입/로그인 (무료)
2. **Workers & Pages → Create → Create Worker** → 이름 `findmatjip-naver` → Deploy
3. **Edit code** → 기존 코드를 지우고 `worker.js` 내용을 붙여넣기 → **Deploy**
4. Worker 화면 **Settings → Variables and Secrets → Add**
   - `HUB_KEY_ID` (Secret) = API HUB Key ID
   - `HUB_KEY` (Secret) = API HUB Key
   - (선택) `HUB_URL` (일반 변수) = 지역 검색 주소가 기본값 `https://naverapihub.apigw.ntruss.com/search/v1/local`과 다를 때
   - 예전 개발자센터 키가 있으면 `NAVER_ID`, `NAVER_SECRET`도 동작 (2027-06-30까지)
5. Worker 주소 확인: `https://findmatjip-naver.<내계정>.workers.dev`

## 3. 앱에 연결
Find맛집 설정(톱니바퀴) → **네이버 리뷰 서버 주소**에 Worker 주소를 넣고 저장.
(`index.html`의 `NAVER_API_DEFAULT`에 넣으면 모든 폰에서 설정 없이 동작합니다.)

## 동작
- 현재 동과 반경 안 주변 동을 찾아 "OO동 맛집" 등으로 최대 20번 검색 (검색당 5곳, sort=comment)
- 반경 밖 가게는 빼고, 여러 검색에서 높은 순위로 나온 가게를 위로 정렬
- 같은 검색어는 Worker에서 6시간 저장해 빠르게 응답하고 네이버 호출 횟수를 아낌 (하루 25,000회 무료)
- 네이버 리뷰 수 숫자 자체는 네이버가 제공하지 않아 순위만 표시

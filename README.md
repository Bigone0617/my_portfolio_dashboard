# 개인 포트폴리오 대시보드

Next.js 기반의 **개인용** 투자 포트폴리오 관리 웹앱입니다. 자산을 직접 입력하고, 손익·비중·간단한 리스크 신호를 한 화면에서 볼 수 있습니다.

## 기술 스택

- Next.js (App Router) · TypeScript · Tailwind CSS
- shadcn/ui · Recharts
- 데이터 저장: **브라우저 LocalStorage** (백엔드 없음)

## 시작하기

개발 서버 실행:

```bash
npm install
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000) 을 엽니다.

- **대시보드** (`/`): 요약 지표, 차트, 리스크 알림
- **자산** (`/assets`): 보유 종목 추가·수정·삭제, 정렬 가능한 표

## 배포 (Vercel)

이 프로젝트는 Next.js App Router라 Vercel에 그대로 올리면 됩니다. **자산·평가 이력은 브라우저 LocalStorage**에만 있으므로, 배포 후에도 데이터는 **각 사용자 기기·브라우저**에만 저장됩니다.

### 1. GitHub에 올리기

```bash
git add .
git commit -m "포트폴리오 대시보드 MVP"
git remote add origin https://github.com/<사용자>/<저장소>.git
git push -u origin main
```

### 2. Vercel에서 Import

1. [vercel.com](https://vercel.com) 로그인 → **Add New… → Project**
2. GitHub 저장소 연결 후 이 저장소 선택
3. Framework는 **Next.js**로 자동 인식됩니다 (Build: `npm run build`, Output: 기본값)

### 3. 환경 변수 (선택)

| 이름 | 필수 | 설명 |
|------|------|------|
| `FINNHUB_API_KEY` | 선택 | 미국 주식·ETF 시세용. 없으면 국내·암호화폐·환율만 사용 |

Vercel 대시보드 → **Project → Settings → Environment Variables** 에서 Production(및 Preview 원하면 Preview)에 추가한 뒤 **Redeploy** 하세요.

로컬에서는 `.env.example`을 복사해 `.env.local`을 만들면 됩니다.

```bash
cp .env.example .env.local
# FINNHUB_API_KEY=발급받은_키
```

### 4. CLI로 배포 (선택)

```bash
npx vercel login
npx vercel          # 프리뷰
npx vercel --prod   # 프로덕션
```

CLI 사용 시에도 `FINNHUB_API_KEY`는 `vercel env add` 또는 대시보드에서 넣으면 됩니다.

### 배포 후 데이터 옮기기

1. 로컬에서 **자산** 페이지 → **데이터보내기 / 가져오기** → **JSON보내기**
2. Vercel 배포 URL 접속 → 같은 메뉴에서 **JSON 가져오기**로 파일 선택

백업 파일에는 **보유 자산**과 **총 평가액 추이** 기록이 포함됩니다.

### 배포 후 확인

- `/` 대시보드, `/assets` 자산 페이지가 열리는지
- **시세 새로고침** 후 상단 환율·총 평가·**총 평가액 추이** 그래프가 쌓이는지
- 해외 종목이 있으면 `FINNHUB_API_KEY` 설정 여부

### 시세·데이터가 안 보일 때

| 증상 | 원인 | 해결 |
|------|------|------|
| 자산 목록이 비어 있음 | LocalStorage는 배포와 무관 | 로컬에서 **JSON보내기** → Vercel URL에서 **JSON 가져오기** |
| `FINNHUB_API_KEY` 넣었는데 해외 시세 실패 | 변수 추가 후 재배포 안 함 | Vercel **Deployments → … → Redeploy** (Production에 변수가 있는지 확인) |
| 키 설정 여부 확인 | 서버만 환경 변수를 읽음 | 배포 URL에서 `https://<도메인>/api/quotes` 접속 → `finnhubConfigured: true` 인지 확인 |
| 일부만 실패·전체 실패 | 종목 수·API 한도·심볼 오류 | **시세 새로고침** 아래 빨간 실패 목록 확인, 티커·통화·국가 필드 점검 |

## 데이터와 확장

- 현재는 `lib/storage.ts`의 LocalStorage 구현(`PortfolioDataSource`)을 사용합니다.
- 동일 인터페이스로 Supabase 등을 붙이면 저장소만 교체하면 됩니다.

## 참고

- 시세는 **시세 새로고침** 시 API(업비트·Yahoo·Finnhub 등)로 현재가를 갱신합니다. 30초 자동 갱신을 켜면 주기적으로 다시 불러옵니다.
- 환율·총 평가는 Frankfurter 등 무료 API를 사용하며, Vercel 서버에서 호출됩니다.

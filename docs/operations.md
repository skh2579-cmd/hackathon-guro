# TWO&ART 홈페이지 운영 가이드

사이트를 실제로 운영할 때 알아야 할 것: 어디서 돌아가는지, 데이터가 어디에 저장되는지, 비용, 비밀번호와 설정을 잃어버렸을 때 복구하는 방법.

---

## 1. 전체 구조: 서비스 3개가 나눠서 일한다

```
 고객 브라우저
     │  ① 페이지 요청 · 견적 접수 · 로그인
     ▼
 ┌──────────────────────┐
 │  Vercel  (사이트 서버) │  화면을 만들고, 로그인·권한 확인. 데이터는 보관하지 않음
 └──────────────────────┘
     │  ② 저장·조회 (서버만 접근 가능)
     ▼
 ┌────────────────────────────────────────────┐
 │  Supabase                                   │
 │   · PostgreSQL DB: 회원, 견적, 주문, 문의 같은 글자 데이터 │
 │   · Storage: 고객이 올린 이미지·디자인 파일, 포트폴리오 사진 │
 └────────────────────────────────────────────┘

 (선택) Resend: 메일 발송 (견적 알림, 비밀번호 재설정)
```

- 사이트 자체는 **Vercel**에 배포돼 있습니다 (현재 주소: hackathon-guro-alpha.vercel.app). GitHub에 push하면 자동으로 새 버전이 올라갑니다.
- **Supabase**는 데이터 창고입니다. 화면은 없고, 사이트 서버만 들어갈 수 있습니다.
- 둘은 `.env`(Vercel에서는 "Environment Variables")에 적힌 주소와 비밀 키로 연결됩니다.

## 2. 고객 정보는 어디에, 어떻게 저장되나

전부 **Supabase PostgreSQL DB**에 표(테이블) 형태로 저장됩니다. Supabase 대시보드 → Table Editor에서 직접 볼 수 있습니다.

| 테이블 | 들어 있는 것 |
| --- | --- |
| `profiles` | 회원 계정: 이메일, 이름, 전화번호, 권한(고객/관리자) |
| `accounts` | 로그인 비밀번호. **암호화(해시)되어 저장돼서 관리자도 원래 비밀번호를 볼 수 없음** |
| `sessions` | 로그인 상태 (기기별) |
| `customers` | 견적·문의를 보낸 고객 연락처 (비회원 포함): 업체명, 담당자, 전화, 이메일, 메모 |
| `quote_requests` | 견적 요청: 의류, 수량, 인쇄 면, 희망 납기, 요청 내용, 개인정보 동의 시각 |
| `orders`, `order_items`, `order_status_logs` | 주문, 금액, 진행 상태와 그 변경 이력 |
| `inquiries` | 문의 글 |
| `designs`, `design_assets` | DESIGN STUDIO 디자인 (배치 정보)과 업로드 파일 목록. 파일 자체는 Storage에 있음 |
| `portfolio`, `site_settings` | 포트폴리오 목록, 연락처 같은 사이트 설정 |
| `admin_activity_logs` | 관리자가 무엇을 바꿨는지 기록 |

**보안**
- 모든 테이블에 RLS(행 수준 보안)가 켜져 있습니다. 외부에서 Supabase 키로 직접 조회해도 0건이 나옵니다. 사이트 서버만 읽고 쓸 수 있습니다.
- 고객은 자기 견적·주문·디자인만 볼 수 있습니다. 다른 고객 데이터는 "없음"으로 응답합니다.
- 자동 백업 범위는 Supabase 요금제마다 다릅니다 (무료는 제한적). 중요한 데이터가 쌓이면 Pro 전환이나 주기적인 내보내기를 고려하세요.

## 3. 고객이 올린 이미지는 어디로, 어떻게 가나

```
고객 브라우저 ──(1) "업로드 주소 주세요"──▶ Vercel 서버
                                             │ 로그인·파일 형식·크기 확인 후
고객 브라우저 ◀──(2) 30분짜리 1회용 업로드 주소──┘
고객 브라우저 ──(3) 파일을 직접 전송──▶ Supabase Storage (비공개 창고)
Vercel 서버 ──(4) 실제 파일 앞부분을 읽어 진짜 이미지인지 검사──▶ 통과하면 견적/디자인에 연결
```

- **비공개 버킷 `townart-private`**: 견적 첨부파일, DESIGN STUDIO 원본·미리보기 이미지.
  - 저장 경로 예: `quotes/<회원ID 또는 guest>/<무작위ID>-파일명.png`, `designs/<회원ID>/...`
  - 인터넷에 공개된 주소가 없습니다. 관리자가 "다운로드"를 누르면 10분 동안만 유효한 서명 링크가 만들어집니다.
- **공개 버킷 `townart-public`**: 포트폴리오 사진 (누구나 볼 수 있는 이미지).
- 허용 형식: PNG·JPG·WebP. 견적 첨부는 PDF·PSD·AI·EPS도 허용합니다. 파일당 최대 15MB, 견적 1건당 5개까지입니다.
- 확장자만 바꾼 가짜 파일은 실제 바이트를 검사해서 차단합니다.
- 업로드만 하고 견적에 연결되지 않은 파일은 관리자 화면에서 정리할 수 있습니다.
- Supabase 대시보드 → Storage에서 파일을 직접 볼 수 있습니다.
- **비회원 DESIGN STUDIO 저장**은 서버가 아니라 고객 브라우저(localStorage)에만 저장됩니다. 다른 기기에서는 보이지 않습니다.

> ⚠️ 현재 배포 사이트에는 Storage 환경변수가 없어서 파일 업로드가 꺼져 있습니다. 대신 "이메일·카카오톡으로 보내주세요"라는 안내가 나옵니다. 4장의 `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`를 Vercel에 등록하면 켜집니다.

## 4. 비용: 돈을 안 내고 쓸 수 있나?

| 서비스 | 무료로 되는 것 | 주의할 점 | 유료 |
| --- | --- | --- | --- |
| **Supabase** | DB 500MB, 파일 1GB, 전송량 5GB/월, 무료 프로젝트 2개 | **7일 동안 DB 사용이 거의 없으면 프로젝트가 자동 일시정지됨** (사이트에서 견적·로그인이 안 됨, 대시보드에서 다시 켜야 함) | Pro 월 $25: 정지 없음, 용량 증가 |
| **Vercel** | Hobby 요금제는 무료 | **Hobby는 "개인·비상업용" 전용**. 매출을 위한 회사 홈페이지는 약관상 Pro가 필요함 | Pro 월 $20 |
| **Resend (메일)** | 하루 100통, 월 3,000통 | 내 도메인을 인증해야 아무 주소로나 보낼 수 있음 | 필요 없을 가능성 높음 |
| **도메인** | 없음 | twonart.com 같은 주소는 별도 구입 | 연 1~3만 원 |

**정리**
- 기능 자체는 무료 요금제로 **전부 동작합니다.** 결제 시스템이 없으니 결제 대행사(PG) 가입도 필요 없습니다.
- 용량은 문제가 되기 어렵습니다. 글자 데이터는 견적 수만 건이 쌓여도 500MB면 충분합니다. 다만 고객 이미지가 파일당 수 MB라면, **1GB는 대략 수백 건 정도**에서 찹니다. 오래된 첨부파일을 정리하거나 Supabase Pro로 올려야 합니다.
- 실제 영업용이라면 약관과 안정성 때문에 **Vercel Pro($20) + Supabase Pro($25) = 월 약 6만 원대**가 정석입니다.
  - 테스트·시범 운영 단계는 무료로 충분합니다.
  - Supabase 일시정지만 막으려면 Supabase만 먼저 Pro로 올리는 방법도 있습니다.

## 5. `.env` 파일을 잃어버렸을 때 복구

`.env`는 보안상 git에 올라가지 않습니다. 원본 값은 아래 두 곳에 있습니다.

1. **Vercel**: 프로젝트 → Settings → Environment Variables
   - 배포 중인 사이트가 쓰는 값이 여기 있습니다. "Sensitive"로 표시된 값은 다시 볼 수 없습니다.
   - 터미널에서 `npx vercel login` → `npx vercel link` → `npx vercel env pull .env`를 실행하면 볼 수 있는 값을 `.env`로 받아옵니다.
2. **Supabase 대시보드**
   - `DATABASE_URL`, `DIRECT_URL`: 상단 **Connect** 버튼 → ORMs → Prisma에서 복사합니다. 비밀번호 부분은 DB 비밀번호입니다.
     - DB 비밀번호를 모르면 Project Settings → Database → **Reset database password**로 새로 만드세요.
     - ⚠️ 비밀번호를 바꾸면 **Vercel의 `DATABASE_URL`, `DIRECT_URL`도 반드시 같이 바꾸고 Redeploy** 해야 합니다. 안 하면 사이트가 멈춥니다.
   - `SUPABASE_URL`: Project Settings → API (`https://<프로젝트ID>.supabase.co`)
   - `SUPABASE_SERVICE_ROLE_KEY`: Project Settings → API Keys → secret 키 (`sb_secret_…`)
3. `BETTER_AUTH_SECRET`: Vercel 값을 못 보면 새로 만들어도 됩니다 (`npx @better-auth/cli secret`). 새로 만들면 모든 사용자가 한 번 로그아웃될 뿐 데이터는 그대로입니다. 로컬과 Vercel 값이 달라도 괜찮습니다.

`.env.example`을 복사해 `.env`를 만들고 위 값을 채우면 됩니다.

## 6. 관리자 비밀번호를 잊어버렸을 때

`.env`(최소 `DATABASE_URL`)만 준비되면 됩니다.

```bash
npm run admin:list                                        # 관리자 계정 이메일 확인
npm run admin:password -- admin@example.com "새비밀번호12자이상"   # 비밀번호 재설정
```

- 해당 이메일 계정이 없으면 관리자 계정을 새로 만듭니다.
- 바꾸면 그 계정의 기존 로그인은 모두 해제됩니다.
- 메일 설정(7장)을 켜면 관리자도 `/forgot-password`에서 일반 고객처럼 메일로 재설정할 수 있습니다.

## 7. 메일 알림 켜기 (선택, 무료)

켜면 이렇게 동작합니다: 새 견적·문의가 들어오면 관리자에게 메일이 가고, 고객은 "비밀번호 찾기"에서 재설정 링크를 받습니다.

1. https://resend.com 가입 → API Keys → 키 발급
2. Vercel Environment Variables에 추가하고 **Redeploy**
   - `RESEND_API_KEY` = 발급한 키
   - `MAIL_FROM` = `TWO&ART <onboarding@resend.dev>` (도메인 인증 전 테스트용. 이 상태에서는 Resend 가입 이메일로만 발송됨)
   - `ADMIN_NOTIFY_EMAIL` = 알림 받을 주소 (쉼표로 여러 개)
3. 고객에게도 보내려면 도메인을 구입한 뒤 Resend → Domains에서 인증하고, `MAIL_FROM`을 `TWO&ART <no-reply@내도메인>`으로 바꿉니다.

설정하지 않으면 메일 기능은 꺼진 채로 정상 동작합니다. 비밀번호 찾기는 연락처 안내로 대체됩니다.

## 8. 검색 노출 (네이버·구글)

- 사이트에 `/sitemap.xml`, `/robots.txt`, 공유 미리보기 이미지가 자동으로 만들어집니다. 관리자·마이페이지는 검색에서 제외됩니다.
- 도메인을 연결하면 Vercel에 `SITE_URL=https://내도메인`을 추가합니다.
- **네이버 서치어드바이저** (searchadvisor.naver.com)
  1. 사이트를 등록하고 소유 확인에서 "HTML 태그"를 선택합니다.
  2. 태그의 content 값을 Vercel `NAVER_SITE_VERIFICATION`에 넣고 Redeploy → 확인 버튼을 누릅니다.
  3. 요청 → 사이트맵 제출에서 `https://내도메인/sitemap.xml`을 입력합니다.
- **구글 서치콘솔**도 같은 방식입니다 (`GOOGLE_SITE_VERIFICATION`).

## 9. 운영 전 꼭 처리할 것

- [ ] **개인정보처리방침 수정**: 현재 "개인정보 위탁"에 로젠택배만 적혀 있습니다. 실제로는 고객 정보가 **Supabase(DB·파일 보관), Vercel(서버)** 에 저장되고, 둘 다 해외 서버입니다. 메일을 켜면 Resend도 해당됩니다. 개인정보보호법상 처리 위탁과 **국외 이전**(이전 국가, 업체, 항목, 기간)을 적어야 합니다. 파일: `src/content/legal/privacy.ts`
- [ ] 카카오톡 채널 주소: 현재 임의 값(`pf.kakao.com/_townart`)입니다. 관리자 → 설정에서 실제 주소로 바꾸세요.
- [ ] 실제 작업 사진으로 교체 (현재 SAMPLE 이미지)
- [ ] Vercel에 Storage 환경변수 등록 → 파일 업로드 켜기
- [ ] 무료 요금제로 계속 운영한다면 Supabase 7일 일시정지 대비 (Pro 전환 또는 주기적 사용)

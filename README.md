# 🧠 AI 퀴즈

> OpenAI GPT-4o와 Firebase를 활용한 사내 교육용 AI 퀴즈 플랫폼

**배포 URL**: https://ai-quiz-app-three-gules.vercel.app

---

## 목차

1. [프로젝트 소개](#프로젝트-소개)
2. [주요 기능](#주요-기능)
3. [화면 미리보기](#화면-미리보기)
4. [기술 스택](#기술-스택)
5. [프로젝트 구조](#프로젝트-구조)
6. [시작하기](#시작하기)
7. [환경변수 설정](#환경변수-설정)
8. [사용 방법](#사용-방법)
9. [보안 주의사항](#보안-주의사항)

---

## 프로젝트 소개

사내 교육 및 온보딩 과정에서 임직원의 학습 효과를 높이기 위한 AI 기반 퀴즈 프로그램입니다.

- **교육담당자**가 학습 주제나 텍스트를 입력하면 **GPT-4o가 자동으로 문제를 생성**합니다.
- **임직원**은 코드 입력 없이도 전체 목록에서 퀴즈를 선택해 바로 참여할 수 있습니다.
- **카운트다운 타이머**로 긴장감을 높이고, **실시간 리더보드**로 경쟁심을 자극합니다.

---

## 주요 기능

### 교육담당자 (관리자)
| 기능 | 설명 |
|------|------|
| AI 문제 생성 | 주제 또는 텍스트를 입력하면 GPT-4o가 객관식 문제 자동 생성 |
| 문제 검토 & 편집 | 생성된 문제 수정, 삭제 가능 |
| 공개/비공개 관리 | 세트별 공개 상태 토글 |
| 코드 자동 발급 | 저장 시 6자리 영숫자 접속 코드 자동 생성 |
| 응시 현황 확인 | 응시 인원, 리더보드 확인 |

### 임직원 (참가자)
| 기능 | 설명 |
|------|------|
| 코드 없이 참여 | 메인 화면의 전체 목록에서 퀴즈 선택 |
| 코드로 직접 참여 | 6자리 코드 입력으로 바로 접속 |
| 타이머 퀴즈 진행 | 문제당 카운트다운, 시간 초과 시 자동 오답 처리 |
| 결과 & 해설 확인 | 정오답 여부와 상세 해설 제공 |
| 실시간 리더보드 | 제출 즉시 반영되는 순위 확인 |

---

## 화면 미리보기

### 참가자 시작 화면
> 코드 입력 또는 전체 목록에서 퀴즈를 선택합니다.

![홈 화면](docs/screenshot-01-home.png)

---

### 관리자 로그인
> 교육담당자 전용 비밀번호 로그인 화면입니다.

![관리자 로그인](docs/screenshot-02-admin-login.png)

---

### 관리자 대시보드
> 퀴즈 세트 목록, 공개 상태, 응시 인원을 한눈에 확인합니다.

![관리자 대시보드](docs/screenshot-03-admin-dashboard.png)

---

### 퀴즈 세트 생성
> 주제 또는 텍스트를 입력하고 설정을 선택한 뒤 AI 문제 생성을 요청합니다.

![퀴즈 세트 생성](docs/screenshot-04-create-quiz.png)

---

## 기술 스택

| 구분 | 기술 |
|------|------|
| 프론트엔드 | React 18 + TypeScript |
| 스타일링 | Tailwind CSS |
| 상태관리 | Zustand |
| 라우팅 | React Router v6 |
| 빌드 도구 | Vite |
| 데이터베이스 | Firebase Firestore (실시간) |
| 파일 저장 | Firebase Storage |
| 서버리스 | Firebase Cloud Functions |
| AI | OpenAI GPT-4o |
| 배포 | Vercel |

---

## 프로젝트 구조

```
KNN_TEST02/
├── src/
│   ├── pages/
│   │   ├── quiz/
│   │   │   ├── Home.tsx            # 시작 화면 (코드 입력 + 전체 목록)
│   │   │   ├── NicknameInput.tsx   # 닉네임 입력
│   │   │   ├── QuizPlay.tsx        # 퀴즈 진행 (타이머 포함)
│   │   │   ├── Results.tsx         # 결과 & 해설
│   │   │   └── Leaderboard.tsx     # 실시간 리더보드
│   │   └── admin/
│   │       ├── AdminLogin.tsx      # 관리자 로그인
│   │       ├── AdminDashboard.tsx  # 대시보드
│   │       ├── CreateQuiz.tsx      # 퀴즈 세트 생성 (AI 연동)
│   │       └── ReviewQuestions.tsx # 문제 검토 & 편집
│   ├── components/
│   │   └── Timer.tsx               # 원형 카운트다운 타이머
│   ├── store/
│   │   └── quizStore.ts            # Zustand 전역 상태
│   ├── firebase/
│   │   ├── config.ts               # Firebase 초기화
│   │   └── quizService.ts          # Firestore CRUD + 리더보드
│   └── types/
│       └── index.ts                # TypeScript 타입 정의
├── functions/
│   └── src/
│       └── index.ts                # Cloud Functions (generateQuestions, submitQuiz)
├── docs/                           # 스크린샷
├── .env                            # 환경변수 (gitignore 처리됨)
├── .gitignore
├── firebase.json
├── firestore.rules
└── vercel.json
```

---

## 시작하기

### 필수 조건

- Node.js 18 이상
- Firebase 프로젝트 (Blaze 플랜 - Cloud Functions 사용을 위해 필수)
- OpenAI API 키

### 설치 및 실행

```bash
# 저장소 클론
git clone <저장소-URL>
cd KNN_TEST02

# 의존성 설치
npm install

# 환경변수 파일 생성 (.env 참고)
cp .env.example .env

# 개발 서버 실행
npm run dev
```

개발 서버: http://localhost:5173

### Firebase Cloud Functions 배포

```bash
cd functions
npm install
firebase deploy --only functions
```

---

## 환경변수 설정

`.env` 파일을 생성하고 아래 값을 채워 넣으세요.

```env
# Firebase
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_MEASUREMENT_ID=

# 관리자 비밀번호 (MVP — 사내망 운영 권장)
VITE_ADMIN_PASSWORD=

# OpenAI (MVP 클라이언트 임시 사용 — 운영 시 Cloud Functions으로 이전)
VITE_OPENAI_API_KEY=
```

> ⚠️ `.env` 파일은 `.gitignore`에 포함되어 있으며, **절대 GitHub에 커밋하지 마세요.**

---

## 사용 방법

### 교육담당자 (관리자)

1. `/admin/login` 접속 → 관리자 비밀번호 입력
2. **+ 퀴즈 생성** 클릭
3. 퀴즈 제목 입력 → 주제 또는 학습 자료 텍스트 입력
4. 문제 수, 난이도, 타이머, 재도전 횟수 설정
5. **AI 문제 생성** 클릭 (GPT-4o가 자동 생성, 약 10~30초 소요)
6. 문제 검토 후 수정 → **저장 & 공개하기**
7. 발급된 6자리 코드를 임직원에게 공유

### 임직원 (참가자)

1. 메인 화면(`/`) 접속
2. **코드로 참여**: 받은 코드 입력 → 참여 버튼
   또는 **목록에서 선택**: 전체 퀴즈 목록에서 원하는 퀴즈 클릭
3. 닉네임 입력 (선택: 부서명)
4. 퀴즈 진행 — 타이머 내 보기 선택 (시간 초과 시 자동 오답 처리)
5. 결과 & 해설 확인 → 리더보드에서 순위 확인

---

## 보안 주의사항

| 항목 | 내용 |
|------|------|
| `.env` 파일 | GitHub 커밋 금지 (`.gitignore` 처리됨) |
| OpenAI API 키 | MVP에서는 클라이언트 임시 사용, **운영 시 Cloud Functions 환경변수로 이전 필수** |
| 관리자 비밀번호 | Vite 빌드에 포함되므로 사내망(VPN) 환경에서만 운영 권장 |
| Phase 2 | Firebase Authentication 도입으로 보안 강화 예정 |

---

## 개발 로드맵

- [x] **Phase 1 (MVP)** — AI 문제 생성, 타이머 퀴즈, 리더보드, 관리자 비밀번호 인증
- [ ] **Phase 2** — Firebase Authentication, PDF 업로드, 문제 편집(드래그앤드롭), 관리자 대시보드 분석
- [ ] **Phase 3** — 부서별 필터링, CSV 내보내기, 모바일 최적화, 접근성 개선

---

*버전: 1.0.0 (MVP) | 최종 수정: 2026-06-24*

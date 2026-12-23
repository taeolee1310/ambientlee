# 이태오 포트폴리오

더하기보다 덜어내는 것이 본질에 가깝다고 믿는 프로덕트 디자이너 이태오의 포트폴리오 사이트입니다.

**사이트:** https://ambientlee.vercel.app

## 무엇이 있나

| 화면 | 내용 |
|---|---|
| 첫 화면 | 이름, 직군, 어린 시절부터 그려 온 정육면체 로고 |
| 프로젝트 | feelm, aiing, 아고다 리디자인 |
| feelm 케이스 | 기회, 문제와 가설, 화면 흐름, 기록, 성과와 다음 |
| 소개 | 일하는 태도, 수상, 경험, 이메일 |

## 문서

| 문서 | 내용 |
|---|---|
| [brand.md](brand.md) | 나는 어떤 사람인가 |
| [DESIGN.md](DESIGN.md) | 색, 글꼴, 움직임 규칙 |
| [역량매트릭스.md](역량매트릭스.md) | 공고가 원하는 것과 내가 가진 것 |
| [최종프로젝트_기획.md](최종프로젝트_기획.md) | 다음 3주 동안 할 일 |
| [위임 로그](docs/위임로그/이태오.md) | AI에게 맡긴 일과 검증 기록 |

## 만든 방법

- HTML, CSS, JavaScript로 만들고 Vite로 묶었습니다. Vite는 여러 파일을 배포용으로 정리해 주는 도구입니다.
- Vercel에 배포했습니다. `main`에 올리면 인터넷 주소에 바로 반영됩니다.
- 로고의 회전과 필름 입자는 라이브러리 없이 코드로 그렸습니다.

## AI 사용 지도

| 부분 | 만든 도구 | 쓴 프롬프트와 기록 | 사람이 결정한 것 |
|---|---|---|---|
| 첫 화면 | Claude Code | [위임 로그 1](docs/위임로그/이태오.md) | 정육면체 로고, 필름 느낌, 화면 떨림 빼기 |
| 프로젝트 목록 | Claude Code | [위임 로그 2](docs/위임로그/이태오.md) | 화면 양쪽 끝에서만 휘게 하기 |
| feelm 케이스 | Claude Code, Figma MCP | [위임 로그 3](docs/위임로그/이태오.md) | 이야기 순서, 넣을 숫자, 뺄 내용 |
| 소개 | Claude Code, Figma MCP | [위임 로그 4](docs/위임로그/이태오.md) | 거창한 내용 대신 사실만 쓰기 |
| 배경 음악 | Claude Code | [위임 로그 5](docs/위임로그/이태오.md) | 음악 고르기, 들어오면 들리게 하기 |
| 문서 정리 | Claude Code | brand.md, DESIGN.md, 역량매트릭스.md | 한 줄 소개, 디자인 규칙 |

## 내 컴퓨터에서 열기

```bash
npm install
npm run dev
```

브라우저에서 `http://127.0.0.1:5180`을 엽니다.

## 출처

feelm 화면의 영화 정보와 포스터는 TMDB에서 가져왔습니다. This product uses the TMDB API but is not endorsed or certified by TMDB.

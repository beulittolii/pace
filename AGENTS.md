# PACE 브라우저 검증

- 브라우저 테스트는 Ego Lite(`ego-browser`)에서 실행한다. Chrome을 직접 실행하는 테스트 스크립트는 사용하지 않는다.
- 캘린더는 `TAILWIND_SCRIPT_PATH`에 로컬 Tailwind 브라우저 번들 경로를 지정하고 `node tests/ego-calendar.cjs`로 테스트 화면을 열 수 있다. 저장은 메모리에서만 이루어진다.
- 날짜 숫자, 빈칸 중앙, 오른쪽 아래 `+`를 각각 눌러 선택한 날짜의 등록창이 열리는지 확인한다. 기존 일정은 상세 화면이 열려야 한다.

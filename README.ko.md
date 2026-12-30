# use-hooks

[English](./README.md) | [한국어](./README.ko.md)

[![npm version](https://img.shields.io/npm/v/@jbpark/use-hooks.svg)](https://www.npmjs.com/package/@jbpark/use-hooks)
[![npm downloads](https://img.shields.io/npm/dm/@jbpark/use-hooks.svg)](https://www.npmjs.com/package/@jbpark/use-hooks)
[![GitHub issues](https://img.shields.io/github/issues/pjb0811/use-hooks)](https://github.com/pjb0811/use-hooks/issues)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

**문서 및 라이브 데모:** https://use-hooks-lab.vercel.app

일반적인 UI 및 상호작용 패턴을 위한 재사용 가능한 React 19 훅 모음입니다. TypeScript로 빌드되었으며, 서버 사이드 렌더링과 클라이언트 사이드 애플리케이션 모두에 최적화되어 있습니다.

## 기능

- **30개 프로덕션 레디 훅** - 스크롤, 뷰포트, 스토리지, 옵저버, 이벤트, 타이밍 등 다양한 유틸리티
- **TypeScript 지원** - 완전한 타입 지원으로 더 나은 개발 경험
- **트리 셰이킹 지원** - 필요한 것만 임포트하세요
- **SSR 안전** - window/document 전역 변수에 대한 보호
- **iOS 최적화** - 모바일 뷰포트 특성에 대한 특별 처리
- **완벽한 정리** - 모든 리스너와 옵저버가 정리됩니다

## 설치

```bash
npm install @jbpark/use-hooks
```

또는 pnpm 사용:

```bash
pnpm add @jbpark/use-hooks
```

## 사용 방법

```tsx
import {
  useLocalStorage,
  useResponsiveSize,
  useThrottledValue,
  useWindowScroll,
} from '@jbpark/use-hooks';

function MyComponent() {
  // localStorage를 사용한 영속적 상태
  const [count, setCount] = useLocalStorage('count', 0);

  // 윈도우 스크롤 위치 추적
  const { y, percent } = useWindowScroll();

  // 브레이크포인트를 포함한 요소 크기 모니터링
  const { size, breakpoint, ref } = useResponsiveSize();

  // 너비 업데이트를 스로틀링
  const throttledWidth = useThrottledValue(size.width, 200);

  return (
    <div ref={ref}>
      <p>Count: {count}</p>
      <p>Scroll: {percent.y}%</p>
      <p>Breakpoint: {breakpoint.current}</p>
      <p>Throttled width: {throttledWidth}</p>
      <button onClick={() => setCount(count + 1)}>증가</button>
    </div>
  );
}
```

## 사용 가능한 훅

| 훅                          | 설명                                                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `useLocalStorage`           | 에러 핸들링이 포함된 JSON 기반 영속 상태 (SSR 안전)                                                           |
| `useSessionStorage`         | `sessionStorage` 기반 영속 상태 (`useLocalStorage`와 같은 API, 탭을 닫으면 삭제)                              |
| `useHistoryState`           | 히스토리 개수 제한을 설정할 수 있는 실행 취소/다시 실행 상태 관리                                             |
| `useControllableState`      | value/defaultValue/onChange prop 조합을 훅 하나로 제어/비제어 상태 관리                                       |
| `useHash`                   | URL 해시를 상태로 읽고 쓰기, 이 훅을 쓰는 모든 컴포넌트가 같은 값을 공유                                      |
| `usePendingCommit`          | 부모가 다시 렌더할 때까지 제어 컴포넌트의 마지막 커밋을 보관, 같은 틱의 커밋이 서로 이어지게 함               |
| `usePrevious`               | 이전 렌더 시점의 값을 반환                                                                                    |
| `useToggle`                 | 토글 함수와 명시적 setter를 제공하는 불리언 상태                                                              |
| `useSet`                    | 키의 `Set`을 상태로 관리 (`add`/`delete`/`toggle`/`set`/`clear`), 변경할 때마다 새 `Set`                      |
| `useMap`                    | 키-값 쌍을 `Map` 상태로 관리 (`set`/`update`/`delete`/`setAll`/`clear`), 변경할 때마다 새 `Map`               |
| `useMultiSelect`            | shift-클릭 범위 선택을 지원하는 체크박스 스타일 다중 선택                                                     |
| `useWindowScroll`           | 윈도우 스크롤 위치 및 백분율 추적 (iOS visualViewport 대응)                                                   |
| `useElementScroll`          | ResizeObserver를 사용한 특정 요소의 스크롤 상태 추적                                                          |
| `useElementPosition`        | 스크롤/리사이즈 시 요소의 바운딩 렉트 모니터링 (요소 참조 지원)                                               |
| `useResponsiveSize`         | Tailwind 유사 또는 사용자 지정 브레이크포인트를 포함한 요소 크기 추적 (debounce)                              |
| `useViewport`               | visualViewport 지원, 인앱 모드 옵션, debounce 포함                                                            |
| `useScrollToElements`       | 키로 요소를 등록하고 키로 스크롤 (오프셋 조절, 가장 가까운 스크롤 조상을 스크롤)                              |
| `useBodyScrollLock`         | 스타일 보존을 포함한 바디 스크롤 잠금/해제 (iOS 특별 처리)                                                    |
| `useIntersectionObserver`   | 뷰포트 교차 추적, `[ref, { entry, isIntersecting }]` 반환, `freezeOnceVisible` 옵션                           |
| `useResizeObserver`         | 콜백 ref로 요소 자체의 너비/높이 추적 (content-box/border-box)                                                |
| `useMutationObserver`       | ref 또는 raw 노드(예: `document.head`)의 DOM 변경 관측                                                        |
| `useEventListener`          | `window`, ref, raw 타겟에 이벤트 리스너 등록/해제                                                             |
| `useDocumentVisibility`     | 페이지가 보이는지(`document.visibilityState`) 추적, 백그라운드 탭에서 작업을 멈출 때 사용                     |
| `useIdle`                   | 사용자가 일정 시간 동안 아무 조작도 하지 않았는지 감지                                                        |
| `useOnlineStatus`           | 브라우저가 네트워크에 연결돼 있는지 추적                                                                      |
| `useBeforeUnload`           | 저장하지 않은 변경이 있는 동안 페이지를 떠나기 전에 브라우저 확인 창 표시 (비활성 시 리스너 없음)             |
| `useHoverOrFocusWithin`     | hover와 focus-within을 별도 상태로 추적, 컨테이너에 펼칠 `{ active, hovered, focusWithin, handlers }`를 반환  |
| `useClickOutside`           | 참조한 요소(들) 바깥 클릭/터치(또는 opt-in `escape`로 `Escape`) 시 콜백 실행, 다중 ref 지원                   |
| `useKeyPress`               | `mod`/`ctrl`/`meta`/`shift`/`alt` 조합과 `space`/`esc` 별칭으로 키 콜백 실행                                  |
| `useRovingFocus`            | 항목 그룹을 Tab 한 번으로 묶고 방향키·Home·End로 포커스 이동 (비활성 항목 건너뜀, RTL, controlled 모드)       |
| `useLongPress`              | 누르고 있는 시간이 충분하면 콜백 실행 (마우스, 터치, 펜, 선택적으로 키보드)                                   |
| `useSplitResize`            | 구분선으로 두 패널 크기를 포인터·키보드로 조절, 컨테이너 대비 퍼센트 (controlled 모드, `onResizeEnd`)         |
| `useFileDrop`               | `accept`/`multiple` 필터링을 갖춘 드래그앤드롭 존, `{ dropRef, isDragging }` 반환                             |
| `useFileToDataUrl`          | `File`/`Blob`을 data URL로 변환                                                                               |
| `useDebouncedCallback`      | deps 변경 시 debounce된 콜백 자동 실행 (`leading`/`autoInvoke` 옵션); 별칭: `useDebounce`                     |
| `useDebouncedValue`         | 변하는 값을 일정 지연으로 debounce                                                                            |
| `useThrottledValue`         | 값 업데이트를 일정 간격으로 제한; 별칭: `useThrottle`                                                         |
| `useThrottledCallback`      | 콜백을 일정 간격으로 제한                                                                                     |
| `useAnimationFrameCallback` | 마지막 호출의 인자로 애니메이션 프레임마다 한 번만 콜백 실행, `[schedule, cancel]`을 반환                     |
| `useAnimationFrameLoop`     | `isRunning`인 동안 애니메이션 프레임마다 경과 시간(ms)으로 콜백 실행, `{ restart }` 반환                      |
| `useTimeout`                | 지연 후 콜백 1회 실행, `{ reset, clear }` 반환 (`null`이면 일시정지)                                          |
| `useInterval`               | 일정 간격으로 콜백 실행 (`null`이면 일시정지)                                                                 |
| `useRecursiveTimeout`       | 비동기/동기 콜백을 재귀적으로 스케줄링                                                                        |
| `useMergedRef`              | 여러 객체/콜백 ref를 하나의 콜백 ref로 병합                                                                   |
| `useImage`                  | 이미지 사전로드 및 `loading`/`error`(`Error`)/`loaded`/`naturalSize`/`attemptCount`/`retry` 노출              |
| `useAsync`                  | deps가 바뀔 때 비동기 작업을 실행하고 `{ value, error, status, rerun }`을 유지, 지난 실행은 abort 후 무시     |
| `useMediaQuery`             | `matchMedia`로 CSS 미디어 쿼리 추적 (SSR 안전, iframe/포털 창을 위한 `target` 옵션)                           |
| `useIsClient`               | 서버와 hydration에서는 `false`, 그 뒤에는 `true`; 브라우저에서만 아는 내용을 hydration 불일치 없이 렌더       |
| `useFullscreen`             | 요소나 페이지 전체(`target: 'page'`)를 전체 화면으로 표시, `{ ref, isFullscreen, toggle, … }` 반환 (SSR 안전) |
| `useOrientationLock`        | 화면 방향을 고정(주로 전체 화면에서), `{ isSupported, lock, unlock, error }` 반환 (SSR 안전)                  |
| `useCopyToClipboard`        | `navigator.clipboard`로 텍스트 복사, `{ copy, copied, error }`를 반환하고 `resetDelay` 뒤에 `copied`를 초기화 |
| `useLatest`                 | 최신 렌더의 값을 항상 담고 있는 ref를 반환                                                                    |
| `useStableValue`            | 얕은 비교로 같으면 객체나 배열의 이전 참조를 유지                                                             |

## v2에서 마이그레이션

v3.0.0은 breaking change가 여럿 포함된 메이저 릴리스입니다. 전후 예제는
[마이그레이션 가이드](./MIGRATION.ko.md)를 참고하세요.

## 개발

```bash
# 라이브러리 빌드 (tsc + tsdown)
pnpm build

# 린트 및 타입 체크
pnpm lint

# prettier로 포맷팅
pnpm exec prettier --write .

# 문서/데모 사이트 시작 (각 훅의 데모는 해당 훅의 문서 페이지에 있습니다)
pnpm --dir website start

# 문서 사이트 의존성 설치 (별도의 pnpm 프로젝트입니다)
pnpm --dir website install
```

두 `package.json` 모두 `packageManager`에 같은 pnpm 버전을 핀하고 있어,
`website/` 안에서 pnpm을 실행해도 `PATH`에 깔린 버전이 아니라 핀된 버전이
쓰입니다. 버전을 올릴 때는 두 곳을 함께 올립니다. pnpm 11 이상은 Node.js 22
이상이 필요합니다(저장소의 `.nvmrc`는 Node 24를 고정합니다).

pnpm 설정은 `.npmrc`가 아니라 `pnpm-workspace.yaml`에 둡니다. 라이브러리는
루트 파일을, 문서 사이트는 `website/pnpm-workspace.yaml`을 씁니다. website 쪽
파일은 `website/`를 별도의 pnpm 루트로 유지하는 역할도 하므로 지우지 않습니다.

## 프로젝트 구조

```
src/
├── hooks/                      # 개별 훅 구현 (훅 1개 = 파일 1개)
│   ├── use-body-scroll-lock.ts
│   ├── use-click-outside.ts
│   ├── use-debounced-value.ts
│   ├── use-element-position.ts
│   ├── use-element-scroll.ts
│   ├── use-history-state.ts
│   ├── use-image.ts
│   ├── use-intersection-observer.ts
│   ├── use-local-storage.ts
│   ├── use-multi-select.ts
│   ├── use-recursive-timeout.ts
│   ├── use-responsive-size.ts
│   ├── use-scroll-to-elements.ts
│   ├── use-throttled-value.ts
│   ├── use-viewport.ts
│   ├── use-window-scroll.ts
│   └── index.ts                # 배럴 익스포트
└── index.ts                    # 패키지 진입점

dist/                            # 빌드된 라이브러리 (ESM + types)
website/                         # Docusaurus 문서 및 데모 사이트
└── src/demo/                    # 훅별 인터랙티브 데모 컴포넌트 1개씩
    └── use-x-demo.tsx           # 해당 훅의 문서 페이지에 그대로 렌더링됨
```

## 빌드 및 배포

배포는 [changesets](https://github.com/changesets/changesets)로 완전히 자동화되어 있습니다:

- `main`으로 향하는 PR마다 AI가 변경 내용을 요약한 changeset 파일을 초안으로 작성합니다.
- `main`에 changeset들이 쌓이면 "Version Packages" PR이 `package.json`의 버전을 승격시키고 `CHANGELOG.md`를 정리합니다.
- 이 PR을 머지하면 빌드, npm 배포, 태그 생성까지 자동으로 진행됩니다.

라이브러리는 다음과 같이 빌드됩니다:

- **ES Module**: `dist/index.mjs`
- **타입 정의**: `dist/index.d.ts`

Docusaurus 문서 사이트는 `website/`에서 빌드되어 Vercel로 배포됩니다
(`vercel.json` 참고).

## 주요 패턴

- **훅 1개 = 파일 1개**: 각 훅은 `src/hooks/use-x.ts` 형태의 단일 파일로 존재하며 (폴더/`index.ts` 없음), `src/hooks/index.ts`에서 재수출됩니다
- **데모 파일 네이밍**: 각 훅의 데모 페이지 파일명은 훅 파일명에 `-demo`를 붙인 `website/src/demo/use-x-demo.tsx` 형태를 따릅니다 (컴포넌트명 자체는 기존처럼 PascalCase 유지, 예: `ClickOutsideDemo`)
- **Window 보호**: `window`/`document`에 접근하는 훅은 SSR 안전성을 위해 `typeof window` 체크 (예: `useLocalStorage`)
- **이벤트 리스너**: 모든 스크롤/리사이즈 리스너는 가능한 한 passive 플래그 사용
- **ResizeObserver**: `useResponsiveSize`와 `useElementPosition`에서 사용하여 성능 최적화
- **requestAnimationFrame**: 스크롤/리사이즈 콜백에서 레이아웃 스래싱 방지
- **iOS 대응**: `useBodyScrollLock`, `useWindowScroll`, `useViewport`에서 iOS의 visualViewport 특성 처리
- **Debounce**: `useResponsiveSize`와 `useViewport`에서 리사이즈 이벤트 디바운싱 지원

## 브라우저 지원

- 최신 브라우저 (Chrome, Firefox, Safari, Edge)
- iOS 12+ (특수한 `visualViewport` 처리 포함)
- SSR 준비 완료 (적절한 보호 포함)

## 기여하기

버그 리포트, 기능 제안, 또는 코드 기여를 환영합니다!

- **버그 리포트**: [Issues](https://github.com/pjb0811/use-hooks/issues)에서 버그를 리포트해주세요
- **기능 제안**: 새로운 기능 아이디어가 있으시면 [Issues](https://github.com/pjb0811/use-hooks/issues)에 제안해주세요
- **코드 기여**: Pull Request를 보내주시면 검토 후 반영하겠습니다

이슈를 생성하기 전에 기존 이슈를 확인해주시면 중복을 방지할 수 있습니다.

## 라이선스

MIT

# 게시판에 설치하기

[日本語](../setup.md) · [English](../en/setup.md) · [简体中文](../zh-Hans/setup.md) · [繁體中文](../zh-Hant/setup.md) · 한국어 · [Español](../es/setup.md) · [Português](../pt/setup.md)

그림 게시판에 ShiPainterNEO를 설치하는 분을 위한 설명입니다. 설치 방법과 실행 매개변수는 [PaintBBS NEO](https://github.com/funige/neo) 최신 버전에 맞추었습니다.

## 필요한 것

- `dist/s-neo.js`와 `dist/s-neo.css`(릴리스의 배포 파일, 또는 [개발](../development.md) (일본어)의 절차에 따라 `pnpm build`로 만든 것)
- ES2020과 Pointer Events를 지원하는 브라우저

## 설치 방법

1. 페이지에서 `s-neo.css`와 `s-neo.js`를 불러옵니다.
2. 그리기 화면을 표시할 위치에 실행 대상 요소를 둡니다. 실행 대상은 `name="paintbbs"`인 `applet` 요소나 `applet-dummy` 요소, 또는 `neo-applet-paintbbs` 클래스를 가진 요소입니다. 페이지에 여러 개가 있으면 문서 순서상 첫 번째 요소만 사용합니다.
3. 페이지를 모두 불러오면 실행 대상이 그리기 화면으로 바뀝니다.

`param` 태그로 실행 매개변수를 전달하는 경우:

```html
<link rel="stylesheet" href="s-neo.css">
<script src="s-neo.js"></script>

<applet-dummy name="paintbbs" width="520" height="460">
  <param name="image_width" value="300">
  <param name="image_height" value="300">
</applet-dummy>
```

스크립트로 실행 매개변수를 전달하는 경우:

```html
<link rel="stylesheet" href="s-neo.css">
<script src="s-neo.js"></script>

<div class="neo-applet-paintbbs" data-width="520" data-height="460"></div>
<script>
  Neo.params = {
    paintbbs: { image_width: 300, image_height: 300 },
  };
</script>
```

`Neo.params`(또는 별칭인 `Neo.param`)가 비어 있지 않으면 `param` 태그보다 우선합니다. 그리기 화면 전체의 크기는 `data-width`·`data-height` 속성으로, 없으면 `width`·`height` 속성으로 정해지며, 둘 다 없을 때는 450×470px입니다.

## 실행 매개변수

값은 모두 문자열로 처리합니다. `#`과 16진수 5자리로 된 색은 앞에 0을 채우고(`#12345` → `#012345`), `TRUE`·`FALSE`는 소문자로 바꿉니다.

| 매개변수 | 내용 | 기본값 |
| --- | --- | --- |
| `image_width`·`image_height` | 캔버스의 너비와 높이(px) | 300 |
| `image_bkcolor` | 캔버스의 배경색 | `#ffffff` |
| `layer_count` | 시작할 때의 레이어 수 | 2 |
| `undo`·`undo_in_mg` | 취소할 수 있는 횟수. `undo`를 `undo_in_mg`의 배수로 올림한 수보다 1 적은 횟수까지 취소할 수 있습니다 | 90·15 |
| `color_1`–`color_14` | 팔레트의 초기 색 | Java판과 같은 14색 |
| `color_bk` | 그리기 화면의 배경색 | `#ccccff` |
| `color_bk2` | 그리기 화면 배경의 격자 색 | `#bbbbff` |
| `tool_color_button` | 도구 버튼의 배경색 | `#e8dfae` |
| `tool_color_button2` | 그리기 방식·마스크 버튼, 슬라이더 양 끝의 버튼, 크기 행, 저장한 펜의 빈 칸과 "▼"의 배경색 | `#f8daaa` |
| `tool_color_text` | 도구 모음의 글자, 버튼의 선 그림, 크기 화살표의 색 | `#773333` |
| `tool_color_frame` | 도구 모음의 테두리 색 | `#000000` |
| `tool_color_bar` | 슬라이더·레이어 행의 바탕색 | `#ddddff` |
| `window_color_bar` | 창과 캔버스의 제목 부분의 배경색 | `#6666ff` |
| `window_color_bar_text` | 창과 캔버스 제목의 글자색 | `#ffffff` |
| `window_color_bk` | 창과 위쪽 막대의 배경색 | `#cfcfff` |
| `window_color_text` | 창과 위쪽 막대의 글자색 | `#505078` |
| `window_color_frame` | 창과 캔버스의 테두리 색 | `#000000` |
| `color_bar` | 캔버스 틀의 스크롤 막대 손잡이 색 | `#6f6fae` |
| `neo_language` | 표시 언어. `ja`·`en`·`zh-Hans`·`zh-Hant`·`ko`·`es`·`pt`([표시 언어](#표시-언어)) | 게시판의 `lang` 속성 |
| `image_canvas` | 시작할 때 맨 아래 레이어에 원래 크기로 놓을 정지 이미지의 URL. 상대 URL은 페이지 기준. 다른 출처의 이미지는 CORS가 필요 | 없음 |
| `pch_file` | 올릴 때 받은 파일(npch)의 URL. 레이어를 원래대로 되돌려 시작하며, `image_canvas`와 `layer_count`는 사용하지 않습니다. 불러올 수 없을 때는 `image_canvas`의 그림으로 시작합니다 | 없음 |
| `thumbnail_type` | `animation`이면 올릴 때 레이어와 그린 과정의 파일(npch)도 보냅니다 | 없음 |
| `neo_record_steps` | `false`이면 npch에 그린 과정을 넣지 않습니다. 레이어는 넣습니다 | `true` |
| `neo_max_pch` | 확장 헤더·PNG·npch 합계의 상한(MB). 넘을 때는 과정을 뺄지, 그림만 올릴지 확인합니다. 0 이하이면 무제한 | 없음 |
| `neo_confirm_unload` | `true`이면 올리지 않은 그림이 있을 때 페이지를 닫기 전에 항상 확인합니다. 지정하지 않으면 자동 저장이 끝나지 않았을 때만 확인합니다 | `false` |
| `neo_emulate_security_error` | `true`이면 조작 횟수나 시간이 부족한 그림은 올리지 못하게 합니다. `security_url`도 필요합니다 | `false` |
| `security_click` | 올리는 데 필요한 최소 조작 횟수. 되돌린 조작도 셉니다 | 없음 |
| `security_timer` | 그리기 화면을 연 뒤 올리기까지 필요한 최소 초 | 없음 |
| `security_url` | 올리지 못하게 했을 때 이동할 페이지. 그림은 자동 저장되며, 그리기 화면으로 돌아오면 이어서 그릴 수 있습니다 | 없음 |
| `url_save` | 그림을 보낼 곳. 페이지의 URL을 기준으로 합니다 | 없음 |
| `url_exit` | 올린 뒤에 이동할 페이지 | `finish.cgi` |
| `send_header` | 올릴 때 보낼 확장 헤더 | 없음 |
| `send_header_image_type` | `true`이면 `image_type=png&`를 붙입니다 | `false` |
| `send_header_count` | `true`이면 올릴 때까지의 작업 횟수를 `count=<횟수>&`로 확장 헤더에 붙입니다. 실행 취소한 작업도 셉니다 | `false` |
| `send_header_timer` | `true`이면 올릴 때까지의 경과 시간을 `timer=<밀리초>&`로 확장 헤더에 붙입니다 | `false` |
| `header_magic` | 보내는 데이터 맨 앞의 식별 문자 | `S` |
| `neo_show_right_button` | `true`이면 터치할 수 없는 기기에서도 오른쪽 클릭을 대신하는 "우클릭" 버튼을 화면 오른쪽 끝에 표시합니다 | `false` |
| `neo_send_with_formdata` | `true`이면 `header`(확장 헤더)와 `picture`(PNG)를 가진 FormData로 보냅니다 | `false` |
| `neo_validate_exact_ok_text_in_response` | `true`이면 응답이 `ok`가 아닐 때 올리기에 실패한 것으로 처리합니다 | `false` |

### CSS로 색 바꾸기

PaintBBS NEO와 마찬가지로 게시판의 CSS로도 색을 바꿀 수 있습니다. PaintBBS NEO용 테마가 있으면 그대로 사용할 수 있습니다.

```css
.NEO .color_bk { color: #999; }
.NEO .color_bk2 { color: #567; }
.NEO .window_color_bk { color: #333; }
```

클래스 이름은 위 표의 `color_bk`·`color_bk2`·`color_bar`, 그리고 `tool_color_`·`window_color_`로 시작하는 매개변수와 같습니다. 어느 클래스든 `color`로 지정합니다. 같은 색을 실행 매개변수로도 지정했을 때는 실행 매개변수를 사용합니다. CSS는 실행되기 전에 불러와져 있어야 합니다.

`tool_color_button2` 클래스는 사용하지 않고 `tool_color_button`의 색을 사용합니다. PaintBBS NEO용 테마에서는 어두운 색인 경우가 많아, 그리기 방식과 마스크 버튼이 이미 선택된 것처럼 보이기 때문입니다. 다른 색으로 하려면 실행 매개변수로 지정하세요.

`window_color_`로 시작하는 색은 PaintBBS NEO에 없으므로, 어디에도 지정이 없으면 다음 클래스의 색으로 보완합니다.

| 색 | 보완하는 클래스 |
| --- | --- |
| `window_color_bk` | `color_icon` |
| `window_color_text`·`window_color_bar_text` | `color_text` |
| `window_color_bar` | `color_bar` |
| `window_color_frame` | `tool_color_frame` |

여기에 없는 매개변수는 읽어 들이지만 아직 사용하지 않습니다.

## 스크립트에서 사용할 수 있는 것

- `Neo`(`window.Neo`, `document.neo`): `version`, `config`(읽어 들인 실행 매개변수), `params`, `init()`, `start()`를 가집니다. `init()`은 실행 대상을 찾으면 `true`를 반환하고, `start()`는 실행 대상을 그리기 화면으로 바꿉니다. 페이지를 불러올 때 자동으로 호출되므로 보통은 호출할 필요가 없습니다.
- `Neo.getColors()`, `Neo.setColors(colors)`, `Neo.setColor(color)`: 게시판의 팔레트 패널 등에서 색을 읽고 씁니다. 그리기 화면이 열린 뒤에 사용할 수 있습니다.
  - `getColors()`는 팔레트의 14색을 `#rrggbb` 형식으로 줄바꿈으로 구분해 반환합니다. 순서는 맨 윗줄부터 왼쪽, 오른쪽입니다.
  - `setColors()`는 같은 형식의 문자열로 팔레트를 바꿉니다. Shift+클릭으로 되돌아가는 색도 바뀌며, 현재 색은 바뀌지 않습니다. 빠진 색과 `#rrggbb`가 아닌 값은 그대로 둡니다. 바꾼 뒤에는 팔레트에서 선택된 색이 없는 상태가 됩니다.
  - `setColor()`는 현재 색을 바꿉니다. 팔레트에서 선택한 색이 있으면 그 색도 바뀝니다. 색은 `#rrggbb`로 지정하며, 다른 형식은 무시합니다.
- `Neo.resizeCanvas()`: 페이지의 CSS 등으로 그리기 화면(`#neo-container`)의 크기를 바꾼 뒤에 호출하면 캔버스 틀과 창을 새 크기에 맞춰 다시 배치합니다. 그림과 배율은 바뀌지 않습니다.
- `paintBBSCallback`: 페이지에 이 이름의 함수가 있으면 그리기 화면을 시작할 때 `paintBBSCallback("start")`를 호출합니다. 시작한 뒤에는 `document.paintbbs`도 `Neo`가 됩니다. 올릴 때는 다음과 같이 호출합니다.
  - `paintBBSCallback("check")`: "올리기"를 눌렀을 때. `false`·`0`을 반환하면 보내지 않고, `true`·`1`을 반환하면 확인 창을 띄우지 않고 보냅니다.
  - `paintBBSCallback("header")`: 보내기 직전. 비어 있지 않은 문자열을 반환하면 `send_header` 대신 확장 헤더로 보냅니다.
- `neo:fullscreenchange`: "창"으로 표시를 전환했을 때 `document`에 전달되는 이벤트입니다. `event.detail.fullscreen`은 화면 전체이면 `true`, 되돌렸으면 `false`입니다.
- `Neo.handleExit`: 함수를 넣어 두면 올린 뒤에 페이지를 이동하는 대신 이 함수를 호출합니다.

## 표시 언어

일본어·영어·중국어 간체·중국어 번체·한국어·스페인어·포르투갈어로 표시할 수 있습니다. 다음 순서로 정합니다.

1. 실행 매개변수 `neo_language`
2. 실행 대상 또는 그 바깥쪽에서 가장 가까운 요소의 `lang` 속성. 보통은 `<html lang="en">`과 같은 게시판의 언어입니다
3. 둘 다 없으면 일본어

`en-US`·`zh-TW`·`pt-BR`처럼 지역을 붙여 지정할 수도 있습니다. `zh`는 간체, `zh-TW`·`zh-HK`·`zh-MO`는 번체입니다. 지원하지 않는 언어에서는 영어로 표시합니다. 재생 화면도 마찬가지입니다. 언어는 실행할 때 정해집니다.

## 올린 그림 받기

"올리기"를 누르면 표시 중인 그림(배경색 위에 표시 중인 레이어를 겹친 이미지)을 PNG로 만들어 `url_save`에 POST합니다. 헤더 `X-Requested-With: PaintBBS`를 붙입니다. 본문은 Java판 시페인터(しぃペインター)와 같은 형식이며, 다음 순서로 이어집니다. 길이는 0으로 채운 10진수 8자리입니다.

1. 식별 문자(`header_magic`, 기본값은 `S`)
2. 확장 헤더의 길이와 확장 헤더
3. PNG의 길이, `\r\n`, PNG
4. `thumbnail_type`이 `animation`일 때만 npch의 길이와 npch

`neo_send_with_formdata`가 `true`이면 대신 FormData로 보냅니다. npch는 `pch`에 들어갑니다.

예를 들어 `send_header_timer`와 `send_header_count`를 모두 `true`로 설정하면 확장 헤더는 `timer=3391&count=2&…`와 같은 형식이 됩니다. FormData에서도 같은 문자열이 HTTP 헤더가 아닌 `header` 필드에 들어갑니다. `timer`의 단위는 밀리초이고, 게시 제한에 쓰이는 `security_timer`의 단위는 초입니다. 브라우저의 임시 저장본을 복원하면 마지막 저장까지의 작업 횟수와 시간을 더합니다. 페이지를 닫아 둔 시간이나, 이미 올린 그림을 이어서 그릴 때 이전 작업의 횟수와 시간은 더하지 않습니다.

응답은 다음과 같이 처리합니다.

- 어느 한 행이 `error`만으로 되어 있고 다음 행으로 이어짐: 그 뒤의 글을 표시하고 그리기 화면에 남습니다.
- `URL:`로 시작함: 그 뒤의 URL로 이동합니다.
- 그 외: `url_exit`로 이동합니다.

## 레이어를 저장하고 이어서 그리기

1. 실행 매개변수에 `thumbnail_type` = `animation`을 지정합니다. 파일 수신을 지원하지 않는 게시판에서는 지정하지 마세요.
2. 올릴 때 받은 npch를 PNG와 짝지어 저장합니다. 내용은 바이너리이며, 맨 앞 4바이트는 `NPCH`입니다.
3. 이어서 그리는 페이지에서 `pch_file`에 npch의 URL을, `image_canvas`에 PNG의 URL을 지정합니다.

과정이 들어 있는 npch에서 다시 시작하면 이전까지의 조작도 "실행 취소"로 취소할 수 있습니다.

npch에는 숨긴 레이어나 다른 그림에 가려 보이지 않는 부분, 도중에 지운 그림도 들어갑니다. 공개되는 곳에 두면 파일을 받은 사람이 볼 수 있습니다.

## 동영상 재생하기

재생 화면에서는 `s-neo.css`와 `s-neo.js`를 불러오고, 이름이 `pch`인 실행 대상을 둡니다. 작성 방법은 그리기 화면과 같으며, `Neo.params`를 사용할 때는 `pch`에 지정합니다. `paintbbs` 실행 대상이 있는 페이지에서는 사용할 수 없습니다.

```html
<div class="neo-applet-pch">
  <param name="image_width" value="300">
  <param name="image_height" value="300">
  <param name="pch_file" value="img/1.npch">
</div>
```

| 이름 | 내용 | 기본값 |
| --- | --- | --- |
| `image_width`·`image_height` | 그림의 크기. npch와 같지 않으면 재생할 수 없습니다 | `300` |
| `pch_file` | npch의 URL | 없음 |
| `speed` | 처음 속도. 음수이면 가장 빠름, 10 이상이면 느림, 그 외에는 보통 | 보통 |
| `image_bkcolor` | 그림의 배경색 | `#ffffff` |
| `window_color_bk`·`window_color_text` | 그림 아래 조작 막대의 배경색과 글자색 | `#cfcfff`·`#505078` |

화면은 그림의 너비에 맞추며, 둔 곳이 좁으면 줄어듭니다.

과정이 들어 있는지는 npch의 헤더로 알 수 있습니다. 5–8번째 바이트가 헤더의 길이(리틀 엔디언 32비트)이고 9번째 바이트부터가 JSON이며, 과정이 있으면 `animation`을 가집니다.

## 아직 지원하지 않는 것

섬네일·JPEG는 보내지 않습니다. `security_post`는 아직 지원하지 않습니다.

조작 횟수와 시간은 브라우저 안에서만 확인합니다. 악의적인 전송은 받는 쪽에서도 막아 주세요.

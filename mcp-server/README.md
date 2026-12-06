# HW-Arch Studio 경량 로컬 MCP 서버 (`mcp-server`)

외부 API 키 없이 **Antigravity**, **Claude Desktop**, **Cursor** 등 사용자가 이미 사용 중인 AI 에이전트에서 로컬 임베디드·IoT 프로젝트 폴더를 자동 스캔해 **`.hw-arch.json`** 아키텍처 설계도를 생성하는 경량 MCP(Model Context Protocol) 서버입니다.

## 제공 도구 (MCP Tools)

| 도구 이름 | 설명 |
| --- | --- |
| `scan_hardware_project` | 지정된 로컬 폴더의 파일 트리와 핵심 소스(`.py`, `.ino`, `.cpp`, `.c`, `.h`, `.js`, `.ts`)를 스캔해 하드웨어 모듈·프로토콜·토픽·코드를 분석하고 `.hw-arch.json` 파일을 자동 생성합니다. |
| `get_hw_arch_schema` | HW-Arch Studio의 정확한 v1 JSON 스키마(하드웨어 28종, 프로토콜 9종, 방향 2종)를 반환해 AI가 생성된 설계도를 더욱 정교하게 다듬을 수 있게 합니다. |

---

## 1. 설치 방법

```bash
cd mcp-server
npm install
```

> Node.js 18 이상이 필요합니다.

---

## 2. Antigravity 연결 설정

Antigravity의 MCP 설정 파일(`mcp_config.json`, 보통 `%USERPROFILE%\.gemini\antigravity\mcp_config.json`)의 `mcpServers` 항목에 아래 내용을 추가한 뒤 Antigravity를 재시작하세요.

```json
{
  "mcpServers": {
    "hw-arch-studio": {
      "command": "node",
      "args": [
        "C:/Users/MSI/Desktop/vibecoding/Antigravity/hw-arch-viewer/mcp-server/index.js"
      ]
    }
  }
}
```

*(경로는 실제 `hw-arch-viewer/mcp-server/index.js`의 절대 경로에 맞게 수정해 주세요.)*

---

## 3. Claude Desktop 연결 설정

Claude Desktop 설정 파일에 아래 블록을 추가하고 앱을 재시작하세요.

- **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`
- **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "hw-arch-studio": {
      "command": "node",
      "args": [
        "C:/Users/MSI/Desktop/vibecoding/Antigravity/hw-arch-viewer/mcp-server/index.js"
      ]
    }
  }
}
```

### Cursor 연결 설정 (선택)
프로젝트 루트 또는 전역 `.cursor/mcp.json`에도 동일한 `mcpServers` 블록을 그대로 넣으면 바로 동작합니다.

---

## 4. 사용 예시

MCP 연결 후 Antigravity나 Claude Desktop 채팅창에 아래와 같이 요청하세요.

> `"C:\projects\smart-greenhouse" 폴더를 scan_hardware_project 도구로 분석해서 .hw-arch.json 파일을 만들어 줘. 생성된 결과를 코드 내용에 맞게 더 정확하게 다듬어 줘.`

생성된 `.hw-arch.json` 파일을 **HW-Arch Studio** 웹앱 상단의 **`[JSON 불러오기]`** 버튼으로 열거나, AI가 출력한 JSON을 **`[AI로 코드 분석]` → Step 2**에 붙여넣으면 캔버스에 하드웨어 연결도와 내부 코드가 즉시 시각화됩니다.

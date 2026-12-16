#!/usr/bin/env bash
# Odyssey Eye one-line installer.
#   curl -fsSL https://raw.githubusercontent.com/islanderwalk/odyssey-eye/master/install.sh | bash
# Clones/updates the repo, wires it into your agent (Claude Code / Codex /
# Cursor) as an MCP server, and smoke-tests the toolbox. No sudo, no
# credentials touched; existing configs are backed up before editing.
set -euo pipefail

DEST="${ODYSSEY_HOME:-$HOME/odyssey-eye}"
REPO="https://github.com/islanderwalk/odyssey-eye.git"

echo "👁️  Odyssey Eye 安裝中…"
if [ -d "$DEST/.git" ]; then
  git -C "$DEST" pull --ff-only
elif [ -f "$DEST/mcp_server.py" ]; then
  echo "使用既有目錄 $DEST"
else
  git clone --depth 1 "$REPO" "$DEST"
fi

# Smoke test the MCP toolbox before wiring anything.
printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \
  | python3 "$DEST/mcp_server.py" | grep -q odyssey_create_run
echo "✓ MCP 工具箱測試通過"

wired=0
if command -v claude >/dev/null 2>&1; then
  claude mcp add odyssey-eye -- python3 "$DEST/mcp_server.py" 2>/dev/null \
    || claude mcp add --scope user odyssey-eye -- python3 "$DEST/mcp_server.py"
  echo "✓ 已加入 Claude Code"; wired=1
fi
if [ -d "$HOME/.codex" ] || command -v codex >/dev/null 2>&1; then
  mkdir -p "$HOME/.codex"
  CFG="$HOME/.codex/config.toml"
  touch "$CFG"; cp "$CFG" "$CFG.bak-odyssey"
  if ! grep -q 'odyssey-eye' "$CFG"; then
    printf '\n[mcp_servers.odyssey-eye]\ncommand = "python3"\nargs = ["%s/mcp_server.py"]\n' "$DEST" >> "$CFG"
  fi
  echo "✓ 已加入 Codex（備份 $CFG.bak-odyssey）"; wired=1
fi
if [ -d "$HOME/.cursor" ]; then
  CFG="$HOME/.cursor/mcp.json"
  [ -f "$CFG" ] && cp "$CFG" "$CFG.bak-odyssey"
  python3 - "$CFG" "$DEST" <<'PY'
import json, pathlib, sys
cfg, dest = pathlib.Path(sys.argv[1]), sys.argv[2]
data = json.loads(cfg.read_text()) if cfg.exists() and cfg.read_text().strip() else {}
data.setdefault("mcpServers", {})["odyssey-eye"] = {
    "command": "python3", "args": [f"{dest}/mcp_server.py"]}
cfg.write_text(json.dumps(data, indent=2))
PY
  echo "✓ 已加入 Cursor"; wired=1
fi

if [ "$wired" = "0" ]; then
  echo "未偵測到 Claude Code / Codex / Cursor。手動設定見 $DEST/docs/AGENT_INTEGRATION.md"
fi
echo ""
echo "完成。啟動本機 bridge（讓前端按鈕能真的開始搜尋）："
echo "  cd $DEST && python3 -m core.bridge"
echo "或重開你的 agent，然後跟它說："
echo "  爬蟲查：台灣發行的 Visa 卡能否在阿富汗 ATM 提款？"

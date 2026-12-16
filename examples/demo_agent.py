#!/usr/bin/env python3
# Simulated fresh agent: connects to the Odyssey Eye MCP server exactly as
# Claude Code / Codex / Cursor would, then asks one travel question.
# Run: python3 examples/demo_agent.py
import json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
proc = subprocess.Popen([sys.executable, str(ROOT / "mcp_server.py")],
                        stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)


def rpc(mid, method, params=None):
    proc.stdin.write(json.dumps({"jsonrpc": "2.0", "id": mid,
                                 "method": method, "params": params or {}}) + "\n")
    proc.stdin.flush()
    return json.loads(proc.stdout.readline())


print("使用者：爬蟲查：台灣發行的 Visa 卡能否在阿富汗 ATM 提款？")
init = rpc(1, "initialize")
print(f"Agent 連上 MCP server：{init['result']['serverInfo']}")
tools = rpc(2, "tools/list")["result"]["tools"]
print("Agent 取得工具：", ", ".join(t["name"] for t in tools))
run = json.loads(rpc(3, "tools/call", {
    "name": "odyssey_create_run",
    "arguments": {"query": "台灣發行的 Visa 卡能否在阿富汗 ATM 提款？",
                  "country": "Afghanistan",
                  "cities": ["Kabul", "Kunduz", "Mazar-i-Sharif", "Herat"],
                  "platforms": ["xiaohongshu", "facebook", "threads", "reddit",
                                "lonely_planet", "caravanistan", "official"],
                  "local_language": "Dari"}})["result"]["content"][0]["text"])
print(f"\nAgent 自動開 run：topic={run['topic']}，展開 {len(run['queries'])} 組查詢")
print("平台路由：")
for r in run["route"]:
    print(f"  - {r['platform']}: 策略 {'/'.join(r['strategy_order'])}，session={r['auth']}")
print("\n下一步（agent 自動執行）：")
for step in run["next_steps"]:
    print(f"  {step}")
proc.stdin.close()
print("\n示範完成：使用者只說一句話，agent 自己呼叫工具箱。")

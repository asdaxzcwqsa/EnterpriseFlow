from __future__ import annotations

import json
import sys

import httpx

BASE_URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8000"


def pretty(payload) -> str:
    return json.dumps(payload, ensure_ascii=False, indent=2)


def main() -> int:
    client = httpx.Client(base_url=BASE_URL, timeout=30.0)
    try:
        print(f"[smoke_test] Checking backend: {BASE_URL}")

        health = client.get("/health")
        health.raise_for_status()
        print("[1] /health ok")
        print(pretty(health.json()))

        documents = client.get("/documents")
        documents.raise_for_status()
        document_items = documents.json().get("items", [])
        print(f"[2] /documents ok, current document count: {len(document_items)}")
        print(pretty(document_items[:4]))

        qa_response = client.post(
            "/chat/agent",
            json={"message": "差旅报销需要准备哪些材料？"},
        )
        qa_response.raise_for_status()
        print("[3] /chat/agent ok")
        print(pretty(qa_response.json()))

        create_task_response = client.post(
            "/tasks",
            json={"flow_type": "reimbursement", "title": "Smoke Test 差旅报销任务"},
        )
        create_task_response.raise_for_status()
        task_payload = create_task_response.json()
        task_id = task_payload["task"]["id"]
        print("[4] /tasks ok")
        print(pretty(task_payload))

        task_status_response = client.get(f"/tasks/{task_id}/status")
        task_status_response.raise_for_status()
        print("[5] /tasks/{id}/status ok")
        print(pretty(task_status_response.json()))

        logs_response = client.get("/logs")
        logs_response.raise_for_status()
        logs_payload = logs_response.json()
        print(f"[6] /logs ok, recent log count: {len(logs_payload.get('items', []))}")
        print(pretty(logs_payload.get("items", [])[:6]))

        print("[smoke_test] Full API smoke test passed.")
        return 0
    except Exception as exc:
        print(f"[smoke_test] Failed: {exc}")
        return 1
    finally:
        client.close()


if __name__ == "__main__":
    raise SystemExit(main())

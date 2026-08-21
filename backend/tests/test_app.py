import os
import shutil
import tempfile
import unittest
from pathlib import Path

os.environ["DATABASE_URL"] = f"sqlite:///{Path(tempfile.mkdtemp()) / 'test_app.db'}"
os.environ["UPLOAD_DIR"] = str(Path(tempfile.mkdtemp()) / "uploads")
os.environ["LLM_PROVIDER"] = "mock"

TEST_DB_DIR = Path(os.environ["DATABASE_URL"].replace("sqlite:///", ""))
TEST_UPLOAD_DIR = Path(os.environ["UPLOAD_DIR"])

from fastapi.testclient import TestClient  # noqa: E402

from app.database import init_db  # noqa: E402
from app.main import app  # noqa: E402


class EnterpriseFlowAppTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        init_db()
        cls.demo_docs_dir = Path(__file__).resolve().parents[2] / "demo_docs"

    @classmethod
    def tearDownClass(cls):
        if TEST_DB_DIR.parent.exists():
            shutil.rmtree(TEST_DB_DIR.parent, ignore_errors=True)
        if TEST_UPLOAD_DIR.parent.exists():
            shutil.rmtree(TEST_UPLOAD_DIR.parent, ignore_errors=True)

    def test_full_backend_flow(self):
        health = self.client.get("/health")
        self.assertEqual(health.status_code, 200)
        self.assertEqual(health.json()["status"], "ok")

        with open(self.demo_docs_dir / "差旅报销制度.md", "rb") as handle:
            upload = self.client.post(
                "/documents/upload",
                files={"file": ("差旅报销制度.md", handle, "text/markdown")},
            )
        self.assertEqual(upload.status_code, 200)

        documents = self.client.get("/documents")
        self.assertEqual(documents.status_code, 200)
        self.assertGreaterEqual(len(documents.json()["items"]), 1)

        search = self.client.get("/documents/search", params={"query": "差旅报销材料", "top_k": 5})
        self.assertEqual(search.status_code, 200)
        self.assertGreaterEqual(len(search.json()["items"]), 1)

        rag = self.client.post("/chat/rag", json={"message": "差旅报销需要准备哪些材料？"})
        self.assertEqual(rag.status_code, 200)
        self.assertIn("answer", rag.json())

        task = self.client.post(
            "/tasks",
            json={"flow_type": "reimbursement", "title": "测试报销任务"},
        )
        self.assertEqual(task.status_code, 200)
        task_id = task.json()["task"]["id"]

        status_response = self.client.get(f"/tasks/{task_id}/status")
        self.assertEqual(status_response.status_code, 200)
        self.assertEqual(status_response.json()["status"], "running")

        advance = self.client.post(f"/tasks/{task_id}/steps/0/complete")
        self.assertEqual(advance.status_code, 200)
        self.assertEqual(advance.json()["task"]["current_step_index"], 1)

        skipped_step = self.client.post(f"/tasks/{task_id}/steps/2/complete")
        self.assertEqual(skipped_step.status_code, 409)

        agent = self.client.post("/chat/agent", json={"message": "任务 1 现在到哪一步了？"})
        self.assertEqual(agent.status_code, 200)
        self.assertIn("intent", agent.json())

    def test_upload_empty_file_returns_error(self):
        response = self.client.post(
            "/documents/upload",
            files={"file": ("empty.txt", b"", "text/plain")},
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["error"]["code"], "http_error")


if __name__ == "__main__":
    unittest.main()

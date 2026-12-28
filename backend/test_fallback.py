"""Checks model fallback against a local stand-in for Groq's API.

Run with: python -m unittest test_fallback
"""

import json
import os
import threading
import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer
from types import SimpleNamespace

PRIMARY_MODEL = "openai/gpt-oss-120b"
BACKUP_MODEL = "openai/gpt-oss-20b"
SECRET_DETAIL = "org_secret"

rate_limited_models = set()
requested_models = []


class GroqStub(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        model = body["model"]
        requested_models.append(model)
        if model in rate_limited_models:
            self.send_response(429)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"error": {"message": SECRET_DETAIL}}).encode())
            return

        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.end_headers()
        chunk = {
            "id": "stub",
            "object": "chat.completion.chunk",
            "created": 1,
            "model": model,
            "choices": [
                {"index": 0, "delta": {"role": "assistant", "content": model}, "finish_reason": None}
            ],
        }
        self.wfile.write(f"data: {json.dumps(chunk)}\n\ndata: [DONE]\n\n".encode())


server = HTTPServer(("127.0.0.1", 0), GroqStub)
threading.Thread(target=server.serve_forever, daemon=True).start()
os.environ["GROQ_API_BASE"] = f"http://127.0.0.1:{server.server_port}"
os.environ["GROQ_API_KEY"] = "test"

from fastapi.testclient import TestClient

import main

SECTION = SimpleNamespace(
    page_content="Built Sinehan",
    metadata={"document": "Projects", "section": "Sinehan", "start_index": 0},
)
main.vector_store = SimpleNamespace(
    get=lambda include: {"ids": ["1"]},
    similarity_search_with_score=lambda query, k: [(SECTION, 0.25)],
)


class FallbackTest(unittest.TestCase):
    def ask(self, *limited_models):
        rate_limited_models.clear()
        rate_limited_models.update(limited_models)
        requested_models.clear()
        return TestClient(main.app).post("/chat", json={"message": "hi"}).text

    def ask_for_events(self, *limited_models):
        lines = self.ask(*limited_models).splitlines()
        return [json.loads(line.removeprefix("data: ")) for line in lines if line.startswith("data: {")]

    def test_uses_primary_model_when_available(self):
        self.assertIn(PRIMARY_MODEL, self.ask())
        self.assertEqual(requested_models, [PRIMARY_MODEL])

    def test_falls_back_when_primary_is_rate_limited(self):
        self.assertIn(BACKUP_MODEL, self.ask(PRIMARY_MODEL))
        self.assertEqual(requested_models, [PRIMARY_MODEL, BACKUP_MODEL])

    def test_explains_how_the_answer_was_made(self):
        search, reply, token, finish = self.ask_for_events()
        self.assertEqual(
            search["trace"]["sources"],
            [
                {
                    "document": "Projects",
                    "section": "Sinehan",
                    "text": "Built Sinehan",
                    "similarity": 0.75,
                    "related": False,
                }
            ],
        )
        self.assertEqual(reply["trace"]["model"], PRIMARY_MODEL)
        self.assertFalse(reply["trace"]["used_backup"])
        self.assertEqual(token, {"token": PRIMARY_MODEL})
        self.assertLessEqual(reply["trace"]["first_token_ms"], finish["trace"]["total_ms"])

    def test_says_when_the_backup_replied(self):
        reply = self.ask_for_events(PRIMARY_MODEL)[1]["trace"]
        self.assertEqual((reply["model"], reply["used_backup"]), (BACKUP_MODEL, True))

    def test_logs_why_the_primary_failed_without_telling_the_visitor(self):
        with self.assertLogs("uvicorn.error", "WARNING") as logs:
            reply = self.ask(PRIMARY_MODEL)
        self.assertEqual(len(logs.output), 1)
        self.assertIn(f"{PRIMARY_MODEL} failed: Error code: 429", logs.output[0])
        self.assertNotIn(SECRET_DETAIL, reply)

    def test_still_shows_sources_when_both_models_fail(self):
        search, failure = self.ask_for_events(PRIMARY_MODEL, BACKUP_MODEL)
        self.assertTrue(search["trace"]["sources"])
        self.assertIn("error", failure)

    def test_hides_provider_details_when_both_fail(self):
        reply = self.ask(PRIMARY_MODEL, BACKUP_MODEL)
        self.assertIn('"error"', reply)
        self.assertNotIn(SECRET_DETAIL, reply)


if __name__ == "__main__":
    unittest.main()

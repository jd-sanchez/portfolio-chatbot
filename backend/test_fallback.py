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

main.vector_store = SimpleNamespace(
    as_retriever=lambda **options: SimpleNamespace(invoke=lambda query: [])
)


class FallbackTest(unittest.TestCase):
    def ask(self, *limited_models):
        rate_limited_models.clear()
        rate_limited_models.update(limited_models)
        requested_models.clear()
        return TestClient(main.app).post("/chat", json={"message": "hi"}).text

    def test_uses_primary_model_when_available(self):
        self.assertIn(PRIMARY_MODEL, self.ask())
        self.assertEqual(requested_models, [PRIMARY_MODEL])

    def test_falls_back_when_primary_is_rate_limited(self):
        self.assertIn(BACKUP_MODEL, self.ask(PRIMARY_MODEL))
        self.assertEqual(requested_models, [PRIMARY_MODEL, BACKUP_MODEL])

    def test_hides_provider_details_when_both_fail(self):
        reply = self.ask(PRIMARY_MODEL, BACKUP_MODEL)
        self.assertIn('"error"', reply)
        self.assertNotIn(SECRET_DETAIL, reply)


if __name__ == "__main__":
    unittest.main()

"""Checks the limits that protect the Groq allowance from a single visitor.

Run with: python -m unittest test_limits
"""

import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

import limits
import main


class LimitsTest(unittest.TestCase):
    def setUp(self):
        limits.request_times.clear()
        self.received_history = None
        self.now = 0
        for patcher in (
            patch.object(main, "stream_rag_response", self.reply),
            patch.object(limits, "monotonic", lambda: self.now),
        ):
            patcher.start()
            self.addCleanup(patcher.stop)
        self.client = TestClient(main.app)

    async def reply(self, query, history, vector_store):
        self.received_history = history
        yield {"token": "hello"}

    def ask(self, message="hi", history=(), visitor="1.1.1.1"):
        return self.client.post(
            "/chat",
            json={"message": message, "history": list(history)},
            headers={"X-Real-IP": visitor},
        )

    def test_blocks_a_visitor_over_the_minute_limit_then_recovers(self):
        for _ in range(limits.MAX_PER_MINUTE):
            self.assertEqual(self.ask().status_code, 200)
        blocked = self.ask()
        self.assertEqual(blocked.status_code, 429)
        self.assertIn("minute", blocked.json()["detail"])
        self.assertEqual(self.ask(visitor="2.2.2.2").status_code, 200)

        self.now += limits.MINUTE_SECONDS
        self.assertEqual(self.ask().status_code, 200)

    def test_blocks_a_visitor_over_the_day_limit_then_recovers(self):
        for _ in range(limits.MAX_PER_DAY):
            self.assertEqual(self.ask().status_code, 200)
            self.now += limits.MINUTE_SECONDS
        blocked = self.ask()
        self.assertEqual(blocked.status_code, 429)
        self.assertIn("tomorrow", blocked.json()["detail"])

        self.now += limits.DAY_SECONDS
        self.assertEqual(self.ask().status_code, 200)

    def test_forgets_visitors_after_a_day(self):
        self.ask()
        self.now += limits.DAY_SECONDS
        self.ask(visitor="2.2.2.2")
        self.assertEqual(set(limits.request_times), {"2.2.2.2"})

    def test_rejects_empty_and_oversized_questions(self):
        self.assertEqual(self.ask("x" * main.MAX_MESSAGE_CHARS).status_code, 200)
        self.assertEqual(self.ask("x" * (main.MAX_MESSAGE_CHARS + 1)).status_code, 422)
        self.assertEqual(self.ask("").status_code, 422)

    def test_keeps_only_recent_history(self):
        turns = [{"role": "user", "content": f"{index} " + "x" * 9000} for index in range(30)]
        self.ask(history=turns)
        self.assertEqual(len(self.received_history), main.MAX_HISTORY_TURNS)
        self.assertTrue(self.received_history[-1]["content"].startswith("29 "))
        self.assertEqual(len(self.received_history[0]["content"]), main.MAX_TURN_CHARS)


if __name__ == "__main__":
    unittest.main()

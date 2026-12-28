"""Checks that questions, including follow-ups, find the right part of the real knowledge base.

Run with: python -m unittest test_follow_up_search
"""

import unittest

from ingest import get_or_create_vector_store
from rag import build_context, build_search_query, choose_sources, rank_sections

SINEHAN = "What is Sinehan and how does it work?"
THESIS = "Tell me about his undergraduate thesis"
MOONCHILD = "What did he work on at Moonchild Productions?"
RUBRIC = "Tell me about Rubric"
WORK = "Walk me through his work experience"

# Earlier questions, the latest question, and text the search has to find.
CASES = [
    # Broad questions need every section of the thesis and every job.
    ([], THESIS, "SQLite with DAO"),
    ([], THESIS, "dual-key JWT"),
    ([], WORK, "### Software Engineer — oboda"),
    ([], WORK, "### Full Stack Developer — CINTERLabs"),
    ([], WORK, "### Software Engineering Intern — Moonchild"),
    ([], WORK, "### Full Stack Developer — Stable Studio"),
    ([SINEHAN], "what stack did it use?", "n8n (automated weekly"),
    ([SINEHAN, "what stack did it use?"], "how many users does it have?", "Grew to 30+ users"),
    ([THESIS], "what database did it use?", "SQLite with DAO"),
    ([MOONCHILD], "how long was he there?", "June 2025"),
    ([MOONCHILD, "where was that?"], "what did he change exactly?", "5 comparison operators"),
    ([RUBRIC, "when did he build it?"], "what model does it use?", "Llama 3.3 70B (feedback"),
    # A change of topic must not be drowned out by the earlier questions.
    ([SINEHAN, "what stack did it use?"], "What did he do at Stable Studio?", "3-person development team"),
    ([RUBRIC, "what model does it use?"], "Does he speak Japanese?", "JLPT"),
    ([THESIS, "was it solo?"], "Where did he study?", "Los Baños (UPLB)"),
    ([SINEHAN, "how many users does it have?"], "How do I contact him?", "Email:"),
]


class FollowUpSearchTest(unittest.TestCase):
    def test_finds_the_right_section(self):
        vector_store = get_or_create_vector_store()
        for earlier_questions, question, expected in CASES:
            history = [{"role": "user", "content": earlier} for earlier in earlier_questions]
            with self.subTest(question=question, earlier=earlier_questions):
                sources = choose_sources(rank_sections(question, history, vector_store))
                self.assertTrue(any(expected in source["text"] for source in sources))
                self.assertLess(len(sources), 16)

    def test_gives_the_model_jobs_newest_first(self):
        ranked = rank_sections(WORK, [], get_or_create_vector_store())
        context = build_context(ranked, choose_sources(ranked))
        jobs = ["— oboda", "— CINTERLabs", "— Moonchild", "— Stable Studio"]
        positions = [context.index(job, context.index("## Work Experience")) for job in jobs]
        self.assertEqual(positions, sorted(positions))

    def test_searches_the_question_alone_when_it_is_the_first(self):
        self.assertEqual(build_search_query(RUBRIC, []), RUBRIC)


if __name__ == "__main__":
    unittest.main()

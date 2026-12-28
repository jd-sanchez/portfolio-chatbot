"""Checks that knowledge-base chunks keep the name of the section they came from.

Run with: python -m unittest test_ingest
"""

import unittest

from ingest import load_and_split_documents


class IngestTest(unittest.TestCase):
    def setUp(self):
        self.chunks = load_and_split_documents()

    def find(self, text):
        return next(chunk for chunk in self.chunks if text in chunk.page_content)

    def test_restores_the_project_name_cut_off_by_the_split(self):
        chunk = self.find("triggered by S3 ObjectCreated")
        self.assertTrue(chunk.page_content.startswith("Rubric — AI-Powered Essay Feedback Platform\n"))
        self.assertEqual(chunk.metadata["section"], "Rubric — AI-Powered Essay Feedback Platform › Key Features")
        self.assertEqual(chunk.metadata["document"], "Projects")

    def test_names_the_job_when_a_chunk_holds_only_one(self):
        section = self.find("### Software Engineer — oboda").metadata["section"]
        self.assertEqual(section, "Work Experience › Software Engineer — oboda (current role)")

    def test_lists_every_section_in_a_merged_chunk(self):
        section = self.find("JLPT").metadata["section"]
        self.assertEqual(section, "Personal Interests, Contact Information, Notes for Recruiters")

    def test_every_chunk_is_named(self):
        self.assertTrue(all(chunk.metadata["section"] for chunk in self.chunks))


if __name__ == "__main__":
    unittest.main()

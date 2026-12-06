"""Regression tests for saving manually authored quiz questions."""
import unittest
from unittest.mock import patch

from flask import Flask

from routes import quizzes


class ManualQuizQuestionTests(unittest.TestCase):
    def setUp(self):
        app = Flask(__name__)
        app.register_blueprint(quizzes.bp, url_prefix="/api/quizzes")
        self.client = app.test_client()
        self.payload = {
            "question_text": "Which planet is listed?",
            "options": ["Mercury", "Venus", "Earth", "Mars"],
            "correct_answer": "Earth",
        }

    def post(self, payload):
        return self.client.post(
            "/api/quizzes/room/ABC123/add-question", json=payload
        )

    @patch.object(quizzes, "get_db")
    def test_accepts_an_offered_answer_and_persists_it(self, get_db):
        rooms = get_db.return_value.quiz_rooms
        rooms.find_one.return_value = {"status": "waiting", "questions": []}

        response = self.post(self.payload)

        self.assertEqual(response.status_code, 200)
        question = response.get_json()["question"]
        self.assertEqual(question["correct_answer"], "Earth")
        self.assertIn(question["correct_answer"], question["options"])
        self.assertEqual(
            rooms.update_one.call_args.args[1]["$push"]["questions"]["correct_answer"],
            "Earth",
        )

    @patch.object(quizzes, "get_db")
    def test_uses_offered_spelling_after_grader_compatible_normalization(self, get_db):
        get_db.return_value.quiz_rooms.find_one.return_value = {
            "status": "waiting", "questions": []
        }
        response = self.post({
            **self.payload,
            "options": ["  Earth ", "Mars"],
            "correct_answer": " EARTH ",
        })

        self.assertEqual(response.status_code, 200)
        question = response.get_json()["question"]
        self.assertEqual(question["options"], ["Earth", "Mars"])
        self.assertEqual(question["correct_answer"], "Earth")

    @patch.object(quizzes, "get_db")
    def test_rejects_an_answer_that_is_not_an_option(self, get_db):
        response = self.post({**self.payload, "correct_answer": "Jupiter"})

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.get_json()["error"], "Correct answer must match one of the options"
        )
        get_db.assert_not_called()

    @patch.object(quizzes, "get_db")
    def test_rejects_invalid_option_or_answer_types(self, get_db):
        for invalid_fields in (
            {"options": "Earth"},
            {"options": ["Earth", " "]},
            {"options": ["Earth", 3]},
            {"correct_answer": 3},
        ):
            with self.subTest(invalid_fields=invalid_fields):
                response = self.post({**self.payload, **invalid_fields})
                self.assertEqual(response.status_code, 400)

        get_db.assert_not_called()


if __name__ == "__main__":
    unittest.main()

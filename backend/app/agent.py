"""Entry point for a chat turn. The agent is rules-first: `engine` owns state, validation and
the approval gate; `language` optionally uses an LLM (Gemini/Claude) ONLY to interpret messages.
See reports/Agent architecture options.md for the rationale."""
from . import db, engine


def handle(case_id, text, files=None):
    db.add_message(case_id, "user", text)
    reply = engine.handle(case_id, text, files or [])
    db.add_message(case_id, "assistant", reply)
    return reply

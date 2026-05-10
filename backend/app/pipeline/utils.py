from __future__ import annotations

import json
import re
from typing import TypeVar

from pydantic import BaseModel, ValidationError

ModelT = TypeVar("ModelT", bound=BaseModel)


def _extract_json_object(text: str) -> dict:
    stripped = text.strip()
    if not stripped:
        raise ValueError("Empty model response")

    try:
        loaded = json.loads(stripped)
    except json.JSONDecodeError:
        loaded = None

    if isinstance(loaded, dict):
        return loaded

    start = stripped.find("{")
    end = stripped.rfind("}")
    if start < 0 or end < 0 or end <= start:
        raise ValueError("Could not locate JSON object in model response")

    candidate = stripped[start : end + 1]
    parsed = json.loads(candidate)
    if not isinstance(parsed, dict):
        raise ValueError("Model response JSON must be an object")
    return parsed


def parse_model_from_text(text: str, model_class: type[ModelT]) -> ModelT:
    try:
        payload = _extract_json_object(text)
    except ValueError:
        lowered = (text or "").strip().lower()
        name = getattr(model_class, "__name__", "")

        if name == "RetrievalDecisionPayload":
            decision = "retrieve" if "retrieve" in lowered else ("skip" if "skip" in lowered else "retrieve")
            payload = {"decision": decision, "reason": None}
        elif name == "QueryRewritePayload":
            payload = {"rewritten_query": (text or "").strip()}
        elif name == "RelevanceGradePayload":
            negative = any(token in lowered for token in ("not relevant", "irrelevant", "no"))
            positive = any(token in lowered for token in ("relevant", "yes"))
            relevant = bool(positive and not negative)
            score = 0.7 if relevant else 0.2
            match = re.search(r"score\s*[:=]\s*(0(?:\.\d+)?|1(?:\.0+)?)", lowered)
            if match:
                try:
                    score = float(match.group(1))
                except ValueError:
                    pass
            payload = {"relevant": relevant, "score": score}
        elif name == "HallucinationGradePayload":
            negative = any(token in lowered for token in ("not grounded", "hallucinat", "unsupported", "no"))
            positive = any(token in lowered for token in ("grounded", "supported", "yes"))
            grounded = bool(positive and not negative)
            reason = (text or "").strip()
            payload = {"grounded": grounded, "reason": (reason[:240] if reason else None)}
        else:
            raise

    try:
        return model_class.model_validate(payload)
    except ValidationError as exc:
        raise ValueError(str(exc)) from exc

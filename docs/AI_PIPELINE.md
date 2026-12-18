# CivicEye AI Intelligence Pipeline

## 1. Computer Vision (`backend/app/ai/vision.py`)
- Supports local YOLO weights when `ENABLE_LOCAL_AI_MODELS=true` and `YOLO_MODEL_PATH` is configured.
- Otherwise runs a clearly labeled Pillow-based image quality & heuristic fallback (`is_fallback: true`).

## 2. NLP Classification (`backend/app/ai/nlp.py`)
- Extracts category prediction, confidence score, hazard keywords, location references, and urgency tier.

## 3. Semantic & Spatial Duplicate Detection (`backend/app/ai/duplicates.py`)
- Combines Haversine distance (`<= 500m`) with Scikit-learn TF-IDF cosine similarity and category matching.
- Never auto-merges complaints; flags `DuplicateCandidate` rows for administrator review.

## 4. Explainable Severity Scoring (`backend/app/ai/severity.py`)
- Computes a `0–100` score from category base weight, urgency bonus, nearby cluster count, safety keywords, and media presence.

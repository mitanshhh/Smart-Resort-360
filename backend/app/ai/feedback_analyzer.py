import re
from datetime import datetime
from typing import Dict, Any, List, Tuple, Optional


class FeedbackAnalyzer:
    """
    NLP & Sentiment Analyzer for Tally Webhook Submissions and Guest Feedback.
    Extracts matrix scores, NPS ratings, guest information, computes sentiment score (0-100),
    and assigns customer intent tags.
    """

    POSITIVE_KEYWORDS = [
        "great", "excellent", "amazing", "wonderful", "fantastic", "friendly", "helpful",
        "superb", "loved", "enjoyed", "courteous", "perfect", "clean", "beautiful",
        "outstanding", "prompt", "delicious", "attentive", "kind", "best", "top-notch"
    ]

    NEGATIVE_KEYWORDS = [
        "bad", "poor", "slow", "dirty", "rude", "unhelpful", "terrible", "awful",
        "broken", "cold", "delay", "noisy", "disappointed", "worst", "unacceptable",
        "bug", "smell", "wait", "expensive", "overpriced", "lacking"
    ]

    INTENT_MAP = {
        "STAFF_PRAISE": ["staff", "hospitality", "concierge", "reception", "waiter", "host", "friendly", "service", "personnel", "team"],
        "ROOM_QUALITY": ["room", "suite", "bed", "bathroom", "cleanliness", "towel", "view", "ac", "aircon", "balcony"],
        "FOOD_DINING": ["food", "restaurant", "breakfast", "dinner", "buffet", "chef", "dining", "meal", "taste", "drink", "cocktail"],
        "CHECKIN_SPEED": ["checkin", "check-in", "checkout", "front desk", "queue", "arrival", "lobby"],
        "AMENITIES_SPA": ["spa", "pool", "swimming", "gym", "beach", "massage", "activity", "sauna", "excursion"],
        "SERVICE_ISSUE": ["slow", "delay", "wait", "broken", "dirty", "issue", "problem", "complain", "noisy"]
    }

    @classmethod
    def parse_tally_payload(cls, payload: Dict[str, Any]) -> Dict[str, Any]:
        """
        Parses raw Tally JSON payload to map question IDs and labels into DB fields.
        """
        data = payload.get("data") if isinstance(payload.get("data"), dict) else {}
        fields = data.get("fields", []) if data and "fields" in data else payload.get("fields", [])

        submission_id = (
            data.get("submissionId") or data.get("responseId") or
            payload.get("submissionId") or payload.get("responseId") or
            f"tally_{int(datetime.now().timestamp())}"
        )
        
        extracted = {
            "eventId": payload.get("eventId") or data.get("eventId"),
            "eventType": payload.get("eventType") or data.get("eventType") or "FORM_RESPONSE",
            "formId": data.get("formId") or payload.get("formId"),
            "formName": data.get("formName") or payload.get("formName") or "Guest Feedback Form",
            "submissionId": submission_id,
            "respondentId": data.get("respondentId") or payload.get("respondentId"),
            "guestName": "Anonymous Guest",
            "guestEmail": None,
            "roomNumber": None,
            "staffScore": 5,
            "roomScore": 5,
            "foodScore": 5,
            "npsScore": 10,
            "comments": "",
            "rawPayload": payload
        }

        comment_parts = []

        for field in fields:
            label = (field.get("label") or "").lower()
            field_type = (field.get("type") or "").upper()
            val = field.get("value")

            if val is None:
                continue

            # Extract Guest Name
            if any(k in label for k in ["guest name", "your name", "full name"]) or (label == "name"):
                if isinstance(val, str) and val.strip():
                    extracted["guestName"] = val.strip()

            # Extract Email
            elif any(k in label for k in ["email", "e-mail"]):
                if isinstance(val, str) and "@" in val:
                    extracted["guestEmail"] = val.strip()

            # Extract Room Number
            elif any(k in label for k in ["room number", "room #", "suite number", "villa number"]) or label.strip() == "room":
                if isinstance(val, (str, int)):
                    extracted["roomNumber"] = str(val).strip()

            # Staff Hospitality & Concierge / Arrival & Check-in
            elif any(k in label for k in ["staff", "hospitality", "arrival", "check-in", "reception", "concierge"]):
                num = cls._extract_numeric_rating(val)
                if num is not None:
                    extracted["staffScore"] = num

            # Room Quality & Cleanliness
            elif any(k in label for k in ["room cleanliness", "room quality", "comfort", "cleanliness", "housekeeping"]):
                num = cls._extract_numeric_rating(val)
                if num is not None:
                    extracted["roomScore"] = num

            # Food & Beverage / Dining
            elif any(k in label for k in ["food", "dining", "restaurant", "meal", "beverage"]):
                num = cls._extract_numeric_rating(val)
                if num is not None:
                    extracted["foodScore"] = num

            # Overall Stay Rating (Star Rating / Matrix)
            elif any(k in label for k in ["overall stay", "overall rating", "overall experience", "rate your stay"]):
                num = cls._extract_numeric_rating(val)
                if num is not None:
                    extracted["overallRating"] = float(num)

            # NPS Score
            elif field_type == "NPS" or any(k in label for k in ["nps", "recommend", "how likely", "promoter"]):
                num = cls._extract_numeric_rating(val, max_val=10)
                if num is not None:
                    extracted["npsScore"] = num

            # Open Text Comments
            elif field_type in ["TEXT", "INPUT_TEXT", "TEXTAREA", "INPUT_LONG_TEXT"] or any(k in label for k in ["comment", "feedback", "improve", "experience", "tell us", "notes"]):
                if isinstance(val, str) and len(val.strip()) > 3 and not any(k in label for k in ["name", "room"]):
                    comment_parts.append(val.strip())
            elif isinstance(val, str) and len(val.strip()) > 10 and not extracted["comments"]:
                comment_parts.append(val.strip())

            # Handle Tally nested MATRIX fields
            if field_type == "MATRIX" and isinstance(val, dict):
                options = field.get("options", [])
                for opt in options:
                    opt_text = (opt.get("text") or "").lower()
                    opt_id = opt.get("id")
                    opt_val = val.get(opt_id)
                    if opt_val is not None:
                        num = cls._extract_numeric_rating(opt_val)
                        if num is not None:
                            if any(k in opt_text for k in ["arrival", "check-in", "staff", "hospitality", "reception"]):
                                extracted["staffScore"] = num
                            elif any(k in opt_text for k in ["room", "cleanliness", "comfort"]):
                                extracted["roomScore"] = num
                            elif any(k in opt_text for k in ["food", "beverage", "dining"]):
                                extracted["foodScore"] = num

        if comment_parts:
            extracted["comments"] = " | ".join(comment_parts)

        # Run NLP Sentiment Analysis
        sentiment_label, sentiment_score, intent_tags, overall_rating = cls.analyze_sentiment_and_intent(
            comments=extracted["comments"],
            staff_score=extracted["staffScore"],
            room_score=extracted["roomScore"],
            food_score=extracted["foodScore"],
            nps_score=extracted["npsScore"]
        )

        extracted["sentimentLabel"] = sentiment_label
        extracted["sentimentScore"] = sentiment_score
        extracted["intentTags"] = intent_tags
        extracted["overallRating"] = overall_rating

        return extracted

    @classmethod
    def _extract_numeric_rating(cls, value: Any, max_val: int = 5) -> Optional[int]:
        """Utility to convert strings, lists, dicts, or numbers to an integer rating."""
        if isinstance(value, (int, float)):
            return max(1, min(max_val, int(value)))
        if isinstance(value, list) and len(value) > 0:
            return cls._extract_numeric_rating(value[0], max_val)
        if isinstance(value, str):
            digits = re.findall(r'\d+', value)
            if digits:
                return max(1, min(max_val, int(digits[0])))
        if isinstance(value, dict):
            first_val = next(iter(value.values()), None)
            if first_val:
                return cls._extract_numeric_rating(first_val, max_val)
        return None

    @classmethod
    def analyze_sentiment_and_intent(
        cls,
        comments: str,
        staff_score: int = 5,
        room_score: int = 5,
        food_score: int = 5,
        nps_score: int = 10
    ) -> Tuple[str, float, List[str], float]:
        """
        Calculates sentiment classification, sentiment score (0-100), intent tags, and overall rating out of 5.
        """
        comment_lower = comments.lower() if comments else ""

        pos_count = sum(1 for kw in cls.POSITIVE_KEYWORDS if kw in comment_lower)
        neg_count = sum(1 for kw in cls.NEGATIVE_KEYWORDS if kw in comment_lower)

        # Weighted calculation combining matrix ratings + text sentiment + NPS
        matrix_avg = (staff_score + room_score + food_score) / 3.0
        nps_scaled = (nps_score / 10.0) * 5.0

        overall_rating = round((matrix_avg * 0.6) + (nps_scaled * 0.4), 1)

        # Sentiment Score calculation (0 to 100)
        base_csat = (overall_rating / 5.0) * 100.0
        text_modifier = (pos_count * 5.0) - (neg_count * 10.0)
        
        sentiment_score = round(max(0.0, min(100.0, base_csat + text_modifier)), 1)

        # Classify Sentiment Label
        if sentiment_score >= 75.0 and neg_count == 0:
            sentiment_label = "POSITIVE"
        elif sentiment_score < 55.0 or neg_count > pos_count:
            sentiment_label = "NEGATIVE"
        else:
            sentiment_label = "NEUTRAL"

        # Detect Intent Tags
        intent_tags = []
        for intent, keywords in cls.INTENT_MAP.items():
            if any(kw in comment_lower for kw in keywords):
                intent_tags.append(intent)

        if not intent_tags:
            if staff_score >= 4:
                intent_tags.append("STAFF_PRAISE")
            if overall_rating >= 4.5:
                intent_tags.append("HIGH_SATISFACTION")
            else:
                intent_tags.append("GENERAL_FEEDBACK")

        return sentiment_label, sentiment_score, intent_tags, overall_rating

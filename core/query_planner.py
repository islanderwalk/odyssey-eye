# Dynamic query expansion: never search only the user's wording.
# Generates success / failure / negation variants in zh / en / ru,
# plus slots the agent fills for the destination's local language.
from __future__ import annotations

TOPIC_KEYWORDS = {
    "atm": {
        "zh": ["取現", "ATM實測", "信用卡提款", "Visa取款失敗", "萬事達卡取現", "銀行卡"],
        "en": ["foreign card ATM withdrawal", "Visa cash advance", "Mastercard withdrawal",
               "ATM foreign card", "card declined"],
        "ru": ["банкомат иностранная карта", "снятие наличных Visa", "Mastercard банкомат"],
    },
    "visa": {
        "zh": ["簽證實測", "落地簽", "被拒入境", "簽證被拒", "台灣護照"],
        "en": ["visa on arrival", "visa refused", "entry denied", "Taiwan passport"],
        "ru": ["виза по прибытии", "отказ во въезде"],
    },
    "border": {
        "zh": ["陸路過境", "口岸開放", "邊境被拒", "過境實測"],
        "en": ["land border crossing", "border closed", "crossing report", "turned back at border"],
        "ru": ["переход границы", "пограничный пункт закрыт"],
    },
    "transport": {
        "zh": ["拼車", "包車價格", "巴士站", "交通實測"],
        "en": ["shared taxi price", "bus station", "how to get to", "transport report"],
        "ru": ["такси цена", "автовокзал"],
    },
    "transit": {
        "zh": ["轉機免簽", "分開出票", "空側轉機", "被拒登機"],
        "en": ["transit without visa", "separate tickets", "airside transfer", "denied boarding"],
        "ru": ["транзит без визы"],
    },
    "sim": {
        "zh": ["SIM卡", "eSIM實測", "上網卡"],
        "en": ["SIM card", "eSIM works", "mobile data"],
        "ru": ["сим карта", "интернет"],
    },
    "permit": {
        "zh": ["旅行許可", "強制導遊", "Permit實測"],
        "en": ["travel permit", "mandatory guide", "permit required"],
        "ru": ["разрешение на поездку"],
    },
    "generic": {
        "zh": ["實測", "親身經歷", "失敗", "被拒"],
        "en": ["first-hand report", "it worked", "it failed", "denied"],
        "ru": ["личный опыт", "не получилось"],
    },
}

FAILURE_MARKERS = {
    "zh": ["失敗", "被拒", "不行", "不能", "踩雷"],
    "en": ["failed", "declined", "denied", "does not work", "not allowed"],
    "ru": ["не работает", "отказ", "нельзя"],
}
SUCCESS_MARKERS = {
    "zh": ["成功", "實測可以", "親測"],
    "en": ["successfully", "it worked", "confirmed"],
    "ru": ["получилось", "работает"],
}


def detect_topic(query: str) -> str:
    q = query.lower()
    hints = {
        "atm": ["atm", "提款", "取現", "visa", "mastercard", "信用卡"],
        "visa": ["簽證", "visa on arrival", "落地簽"],
        "border": ["口岸", "陸路", "border", "過境"],
        "transit": ["轉機", "transit", "layover"],
        "transport": ["拼車", "包車", "巴士", "taxi", "交通"],
        "sim": ["sim", "esim", "上網"],
        "permit": ["許可", "permit", "導遊"],
    }
    # ATM wins over visa when card words appear (Visa the network != visa).
    for topic in ["atm", "transit", "border", "visa", "permit", "sim", "transport"]:
        if any(h in q for h in hints[topic]):
            return topic
    return "generic"


def expand_queries(query, country, cities=(), languages=("zh", "en", "ru"),
                   topic=None, local_language=None):
    # Returns list of dicts: {query, language, intent, round}
    # intent: base | success | failure | negation | local_slot
    topic = topic or detect_topic(query)
    kw = TOPIC_KEYWORDS.get(topic, TOPIC_KEYWORDS["generic"])
    places = [country] + list(cities)
    out, seen = [], set()

    def add(text, lang, intent):
        text = " ".join(text.split())
        if text and text.lower() not in seen:
            seen.add(text.lower())
            out.append({"query": text, "language": lang, "intent": intent, "round": 1})

    add(query, "zh", "base")
    for lang in languages:
        for phrase in kw.get(lang, []):
            add(f"{country} {phrase}", lang, "base")
            for city in cities:
                add(f"{city} {phrase}", lang, "base")
        for marker in SUCCESS_MARKERS.get(lang, []):
            add(f"{country} {kw.get(lang, [''])[0]} {marker}", lang, "success")
        for marker in FAILURE_MARKERS.get(lang, []):
            add(f"{country} {kw.get(lang, [''])[0]} {marker}", lang, "failure")
    if local_language:
        add(f"[LOCAL:{local_language}] agent must translate topic keywords, "
            f"institution names and place spellings before searching", local_language, "local_slot")
    return out


def round_two_queries(new_terms, country):
    # Feed newly discovered banks / places / error messages back in.
    out = []
    for term in new_terms:
        for intent, suffix in [("success", "successfully"), ("failure", "failed declined")]:
            out.append({"query": f"{country} {term} {suffix}", "language": "en",
                        "intent": intent, "round": 2})
    return out

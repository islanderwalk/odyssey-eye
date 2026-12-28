# Baidu Tieba reader, no login needed: search every forum, read a whole thread
# with its nested replies, list a forum's threads.
#   python3 -m core.tieba search "阿富汗 民族"
#   python3 -m core.tieba thread 9204488195
#   python3 -m core.tieba forum 阿富汗
# Request and message formats are ported from aiotieba
# (github.com/lumina37/aiotieba, Unlicense = public domain) to stdlib-only
# code, so there is nothing to install. Read only: no account, no posting.
from __future__ import annotations
import hashlib, json, sys, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone

WEB = "https://tieba.baidu.com"
APP = "https://tiebac.baidu.com"
UA = "OdysseyEye/1.0 (travel research; public sources)"
CLIENT = {1: 2, 2: "12.64.1.1"}  # client type, client version
SEARCH_SALT = "36770b1f34c9bbf2e7d1a99d2b82fa9e"
SEARCH_SORT = {"oldest": 0, "relevance": 2, "newest": 5}
FORUM_SORT = {"reply": 6, "hot": 3, "newest": 1}
BEIJING = timezone(timedelta(hours=8))
# Content fragment types that carry words: text, link, @name, phone, topic, wiki.
TEXT_TYPES = {0, 1, 4, 9, 18, 27, 35, 36, 37, 40}
IMAGE_TYPES = {3, 20}


class TiebaError(RuntimeError):
    """Tieba answered, but with an error (deleted thread, bad parameter ...)."""


# ---- protobuf wire format, only what these messages use ----
def _varint(n):
    out = bytearray()
    while n > 0x7F:
        out.append(n & 0x7F | 0x80)
        n >>= 7
    out.append(n)
    return bytes(out)


def encode(fields):
    """{field number: int | str | dict} -> bytes. Zero and empty are left out."""
    out = b""
    for num, value in sorted(fields.items()):
        if isinstance(value, int):
            if value:
                out += _varint(num << 3) + _varint(value)
            continue
        raw = encode(value) if isinstance(value, dict) else value.encode("utf-8")
        if raw:
            out += _varint(num << 3 | 2) + _varint(len(raw)) + raw
    return out


def _read_varint(raw, i):
    n = shift = 0
    while True:
        byte = raw[i]
        i += 1
        n |= (byte & 0x7F) << shift
        if byte < 0x80:
            return n, i
        shift += 7


class Message:
    """Decoded message; fields are read by number, missing ones are 0 / "" / []."""

    def __init__(self, raw=b""):
        self.fields, i = {}, 0
        while i < len(raw):
            key, i = _read_varint(raw, i)
            num, kind = key >> 3, key & 7
            if kind == 0:
                value, i = _read_varint(raw, i)
            else:
                if kind == 2:
                    size, i = _read_varint(raw, i)
                elif kind in (1, 5):
                    size = 8 if kind == 1 else 4
                else:
                    raise ValueError(f"wire type {kind}")
                value, i = raw[i:i + size], i + size
                if i > len(raw):
                    raise ValueError("message cut short")
            self.fields.setdefault(num, []).append(value)

    def int(self, num):
        return self.fields.get(num, [0])[-1]

    def text(self, num):
        return self.fields.get(num, [b""])[-1].decode("utf-8", "replace")

    def one(self, num):
        return Message(self.fields.get(num, [b""])[-1])

    def all(self, num):
        return [Message(raw) for raw in self.fields.get(num, [])]


# ---- requests ----
def _open(url, data=None, headers=None, timeout=15):
    req = urllib.request.Request(url, data=data, headers={"User-Agent": UA, **(headers or {})})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def _app(path, cmd, request):
    """POST one protobuf request to the app interface, return its data message."""
    boundary = "-*endfield-"
    body = (f'--{boundary}\r\nContent-Disposition: form-data; name="data"; filename="file"'
            "\r\n\r\n").encode() + encode({1: request}) + f"\r\n--{boundary}--\r\n".encode()
    raw = _open(f"{APP}{path}?cmd={cmd}", body, {
        "x_bd_data_type": "protobuf",
        "Content-Type": f'multipart/form-data; boundary="{boundary}"'})
    try:
        reply = Message(raw)
        error = reply.one(1)
        code, message = error.int(1), error.text(2)
    except (ValueError, IndexError, AttributeError, TypeError):
        raise TiebaError("reply is not Tieba data") from None
    if code:
        raise TiebaError(f"{message} ({code})")
    if 2 not in reply.fields:
        raise TiebaError("reply is not Tieba data")
    return reply.one(2)


def day(seconds):
    return datetime.fromtimestamp(seconds, BEIJING).date().isoformat() if seconds else None


def _url(tid):
    return f"{WEB}/p/{tid}"


def _words(contents):
    return "".join(c.text(2) for c in contents if c.int(1) in TEXT_TYPES).strip()


def _names(users):
    return {u.int(2): u.text(4) or u.text(3) for u in users}


def search(query, limit=10, sort="relevance", page=1):
    """Search all forums. Each hit is one post: thread id, title, text, date."""
    params = {"word": query, "pn": page, "rn": max(1, min(50, limit)),
              "st": SEARCH_SORT[sort], "tt": 1, "subapp_type": "pc", "_client_type": 20}
    plain = "".join(f"{k}={v}" for k, v in sorted(params.items())) + SEARCH_SALT
    params["sign"] = hashlib.md5(plain.encode("utf-8"), usedforsecurity=False).hexdigest()
    raw = _open(f"{WEB}/mo/q/search/thread?" + urllib.parse.urlencode(params),
                headers={"Referer": f"{WEB}/f/search/res"})
    try:
        reply = json.loads(raw)
        code = reply["no"]
    except (ValueError, KeyError, TypeError):
        raise TiebaError("reply is not Tieba data") from None
    if code:
        raise TiebaError(f"{reply.get('error')} ({code})")
    hits = []
    for post in reply["data"]["post_list"][:limit]:
        user = post.get("user") or {}
        hits.append({"tid": int(post["tid"]), "url": _url(post["tid"]),
                     "title": post["title"], "text": post["content"],
                     "forum": post["forum_name"], "published": day(post["create_time"]),
                     "author": user.get("show_nickname") or user.get("user_name") or None})
    return hits


def thread(tid, page=1, limit=30, nested=4):
    """Read one page of a thread: every floor, with up to `nested` replies each."""
    data = _app("/c/f/pb/page", 302001, {
        25: CLIENT, 4: int(tid), 18: page, 13: max(2, min(30, limit)),
        8: int(nested > 0), 9: nested, 74: int(nested > 0)})
    info, names = data.one(8), _names(data.all(13))
    starter, floors = info.one(18).int(2) or info.int(56), []
    for post in data.all(6):
        if post.one(78).text(1):  # chat bot, not a person
            continue
        contents = post.all(5)
        floors.append({
            "floor": post.int(3), "published": day(post.int(4)),
            "author": names.get(post.int(19)) or None, "is_starter": post.int(19) == starter,
            "text": _words(contents),
            "images": sum(c.int(1) in IMAGE_TYPES for c in contents),
            "replies": [{"published": day(r.int(3)), "author": names.get(r.int(4)) or None,
                         "text": _words(r.all(2))} for r in post.one(15).all(2)]})
    return {"tid": int(tid), "url": _url(tid), "title": info.text(3),
            "forum": data.one(2).text(2), "published": day(info.int(45)),
            "author": names.get(starter) or None, "reply_num": info.int(4),
            "page": data.one(3).int(3), "pages": data.one(3).int(5), "floors": floors}


def forum(name, limit=30, sort="reply", page=1):
    """List the threads of one forum (吧)."""
    data = _app("/c/f/frs/page", 301001, {
        39: CLIENT, 1: name, 2: limit, 3: limit + 5,
        15: 0 if page == 1 else page, 47: FORUM_SORT[sort]})
    names = _names(data.all(17))
    return [{"tid": t.int(1), "url": _url(t.int(1)), "title": t.text(3),
             "text": _words(t.all(142)), "forum": data.one(2).text(2),
             "published": day(t.int(45)), "author": names.get(t.int(56)) or None,
             "reply_num": t.int(4)} for t in data.all(7)][:limit]


def main(argv=None):
    args = sys.argv[1:] if argv is None else argv
    readers = {"search": search, "thread": thread, "forum": forum}
    if len(args) != 2 or args[0] not in readers:
        print('usage: python3 -m core.tieba search|thread|forum "<query | thread id | forum>"')
        return 2
    print(json.dumps(readers[args[0]](args[1]), ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())

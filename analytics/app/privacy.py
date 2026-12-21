import re

EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
DOC_RE = re.compile(r"\b\d{6,11}(?:-\d)?\b")

def anonymize(text: str, names: list[str] | None = None):
    mp, inv = {}, {}
    def tok(pref, val):
        if val not in mp:
            tk = f"{pref}_{len(mp)+1:02d}"
            mp[val], inv[tk] = tk, val
        return mp[val]
    out = text or ""
    for n in sorted(set(x.strip() for x in (names or []) if x and len(x.strip()) >= 3), key=len, reverse=True):
        out = re.sub(re.escape(n), lambda m: tok("PERS", m.group(0)), out, flags=re.I)
    out = EMAIL_RE.sub(lambda m: tok("MAIL", m.group(0)), out)
    out = DOC_RE.sub(lambda m: tok("ID", m.group(0)), out)
    return out, inv

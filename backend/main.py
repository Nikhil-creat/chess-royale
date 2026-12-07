"""Chess Royale API: opening RAG search + position analysis."""
import json, math, re
from pathlib import Path
import chess
from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel

KB = json.loads((Path(__file__).parent / "data" / "openings.json").read_text())
tok = lambda t: re.findall(r"[a-z0-9]+", t.lower())
df: dict = {}
for k in KB:
    k["t"] = tok(k["name"] + " " + k["text"])
    for w in set(k["t"]):
        df[w] = df.get(w, 0) + 1
idf = lambda w: math.log(1 + len(KB) / df.get(w, 0.5))

def vec(ts):
    v: dict = {}
    for w in ts:
        v[w] = v.get(w, 0) + idf(w)
    return v

def cos(a, b):
    d = sum(a[k] * b[k] for k in a if k in b)
    n = math.sqrt(sum(x * x for x in a.values()) * sum(x * x for x in b.values()))
    return d / n if n else 0.0

VAL = {chess.PAWN: 100, chess.KNIGHT: 320, chess.BISHOP: 330, chess.ROOK: 500, chess.QUEEN: 900}

def evaluate(b: chess.Board) -> int:
    s = sum(v * (len(b.pieces(p, True)) - len(b.pieces(p, False))) for p, v in VAL.items())
    return s if b.turn else -s

def negamax(b, d, a, beta):
    if b.is_checkmate():
        return -99000 - d
    if b.is_stalemate() or b.is_insufficient_material():
        return 0
    if d == 0:
        return evaluate(b)
    for m in b.legal_moves:
        b.push(m)
        v = -negamax(b, d - 1, -beta, -a)
        b.pop()
        if v >= beta:
            return beta
        a = max(a, v)
    return a

app = FastAPI(title="Chess Royale API", version="2.0")

@app.get("/api/health")
def health():
    return {"status": "ok", "openings": len(KB)}

@app.get("/api/openings/search")
def search(q: str = Query(min_length=1, max_length=200)):
    qv = vec(tok(q))
    ranked = sorted(((cos(qv, vec(k["t"])), k) for k in KB), key=lambda x: -x[0])
    return {"results": [{x: k[x] for x in ("name", "eco", "moves", "text")} for s, k in ranked if s > 0.05][:3]}

class Pos(BaseModel):
    fen: str
    depth: int = 2

@app.post("/api/analyze")
def analyze(p: Pos):
    try:
        b = chess.Board(p.fen)
    except ValueError:
        raise HTTPException(422, "Invalid FEN")
    depth = max(1, min(p.depth, 3))
    out = []
    for m in b.legal_moves:
        b.push(m)
        out.append({"move": b.peek().uci(), "score": -negamax(b, depth - 1, -10**9, 10**9)})
        b.pop()
    out.sort(key=lambda x: -x["score"])
    return {"best": out[:3]}

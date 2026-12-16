from fastapi import FastAPI

app = FastAPI(title="LinkPulse")


@app.get("/health")
def health():
    return {"status": "ok"}
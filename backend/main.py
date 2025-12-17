from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import batch

app = FastAPI(title="Visual Catalog Enrichment API")

# Allow CORS for local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(batch.router, prefix="/api/batch", tags=["batch"])

@app.get("/")
def health_check():
    return {"status": "ok", "message": "Visual Catalog API is running"}

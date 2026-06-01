from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import batch, glam, vto, fabrication, accessorization

app = FastAPI(title="Visual Catalog Enrichment API")

# Allow CORS for local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(batch.router, prefix="/api/batch", tags=["Batch"])
print("Enrichment router disabled due to missing file")
# app.include_router(enrichment.router)
app.include_router(glam.router, prefix="/api/glam", tags=["Glam"])
app.include_router(vto.router, prefix="/api/vto", tags=["VTO"])
app.include_router(fabrication.router, prefix="/api/fabrication", tags=["Fabrication"])
app.include_router(accessorization.router, prefix="/api/accessorization", tags=["Accessorization"])

@app.get("/")
def health_check():
    return {"status": "ok", "message": "Visual Catalog API is running"}

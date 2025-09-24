from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
import pandas as pd
import io
from faker import Faker
from typing import List, Dict, Any

app = FastAPI(title="Book CSV Editor API")

# --- Allow frontend to connect ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Change if deployed
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

fake = Faker()

# -----------------------------
# Utility: Generate Fake Data
# -----------------------------
def generate_sample_data(num_rows: int = 10000) -> List[Dict[str, Any]]:
    """Generate sample book data"""
    genres = [
        'Fiction', 'Non-Fiction', 'Science Fiction', 'Fantasy',
        'Mystery', 'Romance', 'Thriller', 'Biography', 'History', 'Science'
    ]
    
    return [
        {
            'Title': fake.sentence(nb_words=3).replace('.', ''),
            'Author': fake.name(),
            'Genre': fake.random_element(genres),
            'PublishedYear': fake.year(),
            'ISBN': fake.isbn13()
        }
        for _ in range(num_rows)
    ]

# -----------------------------
# Root Route
# -----------------------------
@app.get("/")
async def root():
    return {"message": "Book CSV Editor API is running"}

# -----------------------------
# Generate Sample Data
# -----------------------------
@app.get("/api/generate-sample")
async def generate_sample_csv(rows: int = 10000):
    """
    Generate 10,000 sample rows dynamically
    """
    books = generate_sample_data(rows)
    return {"data": books, "rowCount": len(books)}

# -----------------------------
# Upload CSV and Parse
# -----------------------------
@app.post("/api/upload")
async def upload_csv(file: UploadFile = File(...)):
    """
    Handle CSV file upload and convert to JSON
    """
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="File must be a CSV")

    try:
        contents = await file.read()
        df = pd.read_csv(io.BytesIO(contents))

        # Validate required columns
        required_columns = ['Title', 'Author', 'Genre', 'PublishedYear', 'ISBN']
        missing_cols = [col for col in required_columns if col not in df.columns]
        if missing_cols:
            raise HTTPException(
                status_code=400,
                detail=f"Missing required columns: {missing_cols}"
            )

        records = df.to_dict(orient='records')
        return {"data": records, "rowCount": len(records)}

    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error processing CSV: {str(e)}")

# -----------------------------
# Download Edited Data as CSV
# -----------------------------
@app.post("/api/download")
async def download_csv(data: Dict[str, Any]):
    """
    Convert JSON back to downloadable CSV
    """
    try:
        df = pd.DataFrame(data['records'])
        csv_buffer = io.StringIO()
        df.to_csv(csv_buffer, index=False)
        csv_buffer.seek(0)

        # Stream back as downloadable CSV
        return StreamingResponse(
            iter([csv_buffer.getvalue()]),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=edited_books.csv"}
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error generating CSV: {str(e)}")

# -----------------------------
# Run locally
# -----------------------------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
























# from fastapi import FastAPI, UploadFile, File, HTTPException
# from fastapi.middleware.cors import CORSMiddleware
# from fastapi.responses import Response
# import pandas as pd
# import io
# from faker import Faker
# from typing import List, Dict, Any
# import json

# app = FastAPI(title="Book CSV Editor API")

# # CORS middleware
# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=["http://localhost:3000"],
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )

# fake = Faker()

# def generate_sample_data(num_rows: int = 10000) -> List[Dict[str, Any]]:
#     """Generate sample book data"""
#     genres = ['Fiction', 'Non-Fiction', 'Science Fiction', 'Fantasy', 'Mystery', 
#               'Romance', 'Thriller', 'Biography', 'History', 'Science']
    
#     books = []
#     for _ in range(num_rows):
#         books.append({
#             'Title': fake.sentence(nb_words=3).replace('.', ''),
#             'Author': fake.name(),
#             'Genre': fake.random_element(genres),
#             'PublishedYear': fake.year(),
#             'ISBN': fake.isbn13()
#         })
#     return books

# @app.get("/")
# async def root():
#     return {"message": "Book CSV Editor API"}

# @app.get("/api/generate-sample")
# async def generate_sample_csv(rows: int = 10000):
#     """Generate sample CSV data"""
#     books = generate_sample_data(rows)
#     df = pd.DataFrame(books)
    
#     # Convert to CSV
#     csv_buffer = io.StringIO()
#     df.to_csv(csv_buffer, index=False)
#     csv_buffer.seek(0)
    
#     return {"data": books, "csv": csv_buffer.getvalue()}

# @app.post("/api/upload")
# async def upload_csv(file: UploadFile = File(...)):
#     """Handle CSV file upload"""
#     if not file.filename.endswith('.csv'):
#         raise HTTPException(status_code=400, detail="File must be a CSV")
    
#     try:
#         contents = await file.read()
#         df = pd.read_csv(io.BytesIO(contents))
        
#         # Validate required columns
#         required_columns = ['Title', 'Author', 'Genre', 'PublishedYear', 'ISBN']
#         if not all(col in df.columns for col in required_columns):
#             raise HTTPException(
#                 status_code=400, 
#                 detail=f"CSV must contain columns: {required_columns}"
#             )
        
#         # Convert to records
#         records = df.to_dict('records')
#         return {"data": records, "rowCount": len(records)}
    
#     except Exception as e:
#         raise HTTPException(status_code=400, detail=f"Error processing CSV: {str(e)}")

# @app.post("/api/download")
# async def download_csv(data: Dict[str, Any]):
#     """Convert JSON data back to CSV"""
#     try:
#         df = pd.DataFrame(data['records'])
        
#         # Create CSV response
#         csv_buffer = io.StringIO()
#         df.to_csv(csv_buffer, index=False)
#         csv_buffer.seek(0)
        
#         return Response(
#             content=csv_buffer.getvalue(),
#             media_type="text/csv",
#             headers={"Content-Disposition": "attachment; filename=edited_books.csv"}
#         )
#     except Exception as e:
#         raise HTTPException(status_code=400, detail=f"Error generating CSV: {str(e)}")

# if __name__ == "__main__":
#     import uvicorn
#     uvicorn.run(app, host="0.0.0.0", port=8000)
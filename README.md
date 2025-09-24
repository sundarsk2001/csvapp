NOTION PRESS CSV MANAGER

A web application to upload, view, edit, filter, and download large CSV files (10,000+ rows) of book data.
Frontend: Next.js
Backend: FastAPI + Pandas

----------------------------------------
FEATURES
----------------------------------------
- Upload CSV files (Title, Author, Genre, PublishedYear, ISBN)
- View data in a virtualized table (smooth for 10k+ rows)
- Double-click to edit a cell
- Filter rows dynamically
- Reset table to original uploaded CSV
- Download edited CSV
- Responsive UI for desktop and mobile

----------------------------------------
REQUIREMENTS
----------------------------------------
- Node.js >= 18
- Python >= 3.10
- npm
- pip

----------------------------------------
FOLDER STRUCTURE
----------------------------------------
notionpress-csv-app/
|
├── backend/
|   ├── main.py
|   ├── venv/ (optional)
|   └── requirements.txt
|
└── frontend/
    ├── app/
    |   ├── page.jsx
    |   └── globals.css
    ├── next.config.js
    ├── package.json

----------------------------------------
BACKEND SETUP (FASTAPI)
----------------------------------------
1. Navigate to backend folder:
   cd backend

2. (Optional) Create virtual environment:
   python -m venv venv
   Activate:
   Windows: venv\Scripts\activate
   Mac/Linux: source venv/bin/activate

3. Install dependencies:
   pip install fastapi==0.104.1 uvicorn==0.24.0 pandas==2.1.3 python-multipart==0.0.6 faker==19.6.2 python-dateutil==2.8.2

4. Run backend server:
   uvicorn main:app --reload --port 5000

Backend URL: http://127.0.0.1:5000
API Endpoints:
- /upload  (POST CSV file)
- /download (POST edited rows)

----------------------------------------
FRONTEND SETUP (NEXT.JS)
----------------------------------------
1. Navigate to frontend folder:
   cd frontend

2. Install dependencies:
   npm install
   npm install axios file-saver react-window

3. (Optional) Configure API proxy in next.config.js:



4. Run frontend (development):
npm run dev
Frontend URL: http://localhost:3000

5. Production build:
npm run build
npm run start

----------------------------------------
USAGE
----------------------------------------
1. Open browser at http://localhost:3000
2. Click "Upload CSV" and select your CSV file
3. Table loads data (virtualized scrolling)
4. Double-click a cell to edit
5. Type in "Filter rows..." to filter
6. Click "Reset" to revert to original CSV
7. Click "Download CSV" to save edited file

----------------------------------------
OPTIONAL: GENERATE FAKE CSV
----------------------------------------
Use Python Faker to create 10,000+ book entries:

import pandas as pd
from faker import Faker

fake = Faker()
data = []

for _ in range(10000):
 data.append({
     "Title": fake.sentence(nb_words=3),
     "Author": fake.name(),
     "Genre": fake.word(),
     "PublishedYear": fake.year(),
     "ISBN": fake.isbn13()
 })

df = pd.DataFrame(data)
df.to_csv("books.csv", index=False)
print("books.csv generated!")

----------------------------------------
NOTES
----------------------------------------
- Backend has CORS enabled for frontend communication
- Virtualized table ensures smooth performance with large CSV
- Always download CSV after editing to save changes

----------------------------------------
REFERENCES
----------------------------------------
- FastAPI Docs: https://fastapi.tiangolo.com/
- Next.js Docs: https://nextjs.org/docs
- React Window Docs: https://react-window.vercel.app/#/

----------------------------------------
MADE WITH ❤️ BY SUNDAR S

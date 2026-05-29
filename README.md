# User Profile Card Generator (Cardify)

A full-stack, responsive web application that generates interactive profile cards. Built with a **Python Flask** backend and a modern **HTML/CSS/Vanilla JS** frontend, featuring **MongoDB** for database persistence.

## Features

- **Split Screen Responsive Design**: Responsive layout that folds into a single column on mobile.
- **Glassmorphism Theme**: Obsidian dark mode with glowing accents, gradients, animations, and hover tilt effects.
- **Asynchronous Card Creation**: Generated on-the-fly without page reloads using `async/await` and the `Fetch API`.
- **Database Persistence**: Stores all generated profile cards in a local or cloud **MongoDB** instance.
- **Dynamic Connections Gallery**: Dynamically displays cards saved in MongoDB, updating in real-time when new cards are generated.
- **Robust Field Validation**: Complete client-side validation as well as server-side validation highlighting error inputs.
- **Interactive Sharing**: Copy simulated profile links to clipboard with custom toast alerts.

---

## Folder Structure

```text
User Profile Card Generator/
├── backend/
│   ├── app.py               # Flask backend with validation and database operations
│   ├── requirements.txt     # Python requirements
│   └── .env                 # Backend configuration
├── frontend/
│   ├── index.html           # Main HTML structure
│   ├── style.css            # Styles, glassmorphism UI rules, and animations
│   └── script.js            # Frontend DOM control and API calls
└── README.md                # System documentation
```

---

## Setup & Running Instructions

### 1. Database (MongoDB) Setup
Make sure MongoDB is running on your system.
- If you have MongoDB installed locally, the default connection URL is `mongodb://localhost:27017/`.
- If you are using MongoDB Atlas, update the connection URI in `backend/.env` file.

### 2. Backend Setup
1. Open your terminal and navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Create a virtual environment (optional but recommended):
   ```bash
   python -m venv .venv
   ```
3. Activate the virtual environment:
   - **Windows (PowerShell)**:
     ```powershell
     .\.venv\Scripts\Activate.ps1
     ```
   - **macOS/Linux**:
     ```bash
     source .venv/bin/activate
     ```
4. Install the required libraries:
   ```bash
   pip install -r requirements.txt
   ```
5. Run the Flask application:
   ```bash
   python app.py
   ```
   The API server will start on [http://127.0.0.1:5000](http://127.0.0.1:5000).

### 3. Frontend Setup
1. Since the frontend is written in pure vanilla HTML/CSS/JavaScript, you can run it directly:
   - Open `frontend/index.html` in your web browser.
   - Alternatively, you can use a local development server like **Live Server** (VS Code extension) or Python's HTTP server:
     ```bash
     cd frontend
     python -m http.server 8000
     ```
     Then open [http://localhost:8000](http://localhost:8000) in your browser.

---

## API Endpoints

### 1. Generate & Save Profile Card
- **Endpoint**: `POST /api/profile`
- **Request Body** (JSON):
  ```json
  {
    "name": "Alex Rivera",
    "role": "Senior Engineer",
    "location": "San Francisco, CA",
    "image_url": "https://example.com/avatar.png",
    "bio": "Building high-performance applications."
  }
  ```
- **Response** (201 Created):
  ```json
  {
    "status": "success",
    "message": "Profile processed and saved to database successfully!",
    "data": {
      "_id": "64bc3e89a...",
      "name": "Alex Rivera",
      "role": "Senior Engineer",
      "location": "San Francisco, CA",
      "image_url": "https://example.com/avatar.png",
      "bio": "Building high-performance applications."
    }
  }
  ```

### 2. Get All Profile Cards
- **Endpoint**: `GET /api/profiles`
- **Response** (200 OK):
  ```json
  {
    "status": "success",
    "count": 1,
    "data": [
      {
        "_id": "64bc3e89a...",
        "name": "Alex Rivera",
        "role": "Senior Engineer",
        "location": "San Francisco, CA",
        "image_url": "https://example.com/avatar.png",
        "bio": "Building high-performance applications."
      }
    ]
  }
  ```

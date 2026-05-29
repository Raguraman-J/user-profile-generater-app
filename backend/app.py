from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import os
import uuid
import urllib.parse
from dotenv import load_dotenv
from pymongo import MongoClient
from bson import ObjectId
from werkzeug.utils import secure_filename

# Load environment variables from .env file
load_dotenv()

app = Flask(__name__)
# Enable CORS for all routes, allowing requests from our frontend
CORS(app)

# File Upload Configuration
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}
MAX_FILE_SIZE_MB = 5
UPLOADS_DIR = os.path.join(os.path.dirname(__file__), 'uploads')
os.makedirs(UPLOADS_DIR, exist_ok=True)  # Create uploads directory if not exists

def allowed_file(filename):
    """Check if the uploaded file has an allowed image extension."""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

# MongoDB Configuration
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/")
db_client = None
db = None
profiles_col = None

try:
    # Initialize MongoDB Client
    db_client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=2000)
    # Ping the server to check connection
    db_client.server_info()
    db = db_client["profile_card_generator"]
    profiles_col = db["profiles"]
    print("Successfully connected to MongoDB!")
except Exception as e:
    print(f"WARNING: Could not connect to MongoDB: {e}")
    print("The server will run, but database features will return errors.")

# Helper function to validate URLs
def is_valid_url(url_string):
    try:
        result = urllib.parse.urlparse(url_string)
        # Check that it has a scheme (http or https) and a network location (domain)
        if not all([result.scheme, result.netloc]):
            return False
        # Limit to standard web protocols
        if result.scheme not in ['http', 'https']:
            return False
        return True
    except Exception:
        return False

# Helper function to serialize MongoDB documents to JSON-safe dictionary
def serialize_doc(doc):
    if not doc:
        return None
    doc['_id'] = str(doc['_id'])
    return doc

@app.route('/api/profile', methods=['POST'])
def generate_profile():
    # Verify database connection is active
    if profiles_col is None:
        return jsonify({
            "status": "error",
            "message": "Database service is currently unavailable. Please make sure MongoDB is running."
        }), 503

    # Parse incoming JSON data
    data = request.get_json()
    
    if not data:
        return jsonify({
            "status": "error",
            "message": "No data provided. Please send JSON payload."
        }), 400

    # Extract fields with fallback defaults
    name = data.get('name', '').strip()
    bio = data.get('bio', '').strip()
    image_url = data.get('image_url', '').strip()
    role = data.get('role', '').strip()
    location = data.get('location', '').strip()

    errors = {}

    # 1. Validate Name
    if not name:
        errors['name'] = "Name is required."
    elif len(name) < 2:
        errors['name'] = "Name must be at least 2 characters long."
    elif len(name) > 50:
        errors['name'] = "Name cannot exceed 50 characters."

    # 2. Validate Bio
    if not bio:
        errors['bio'] = "Bio is required."
    elif len(bio) < 5:
        errors['bio'] = "Bio must be at least 5 characters long."
    elif len(bio) > 200:
        errors['bio'] = "Bio cannot exceed 200 characters."

    # 3. Validate Role
    if not role:
        errors['role'] = "Role/Title is required."
    elif len(role) < 2:
        errors['role'] = "Role must be at least 2 characters long."
    elif len(role) > 50:
        errors['role'] = "Role cannot exceed 50 characters."

    # 4. Validate Location
    if not location:
        errors['location'] = "Location is required."
    elif len(location) < 2:
        errors['location'] = "Location must be at least 2 characters long."
    elif len(location) > 50:
        errors['location'] = "Location cannot exceed 50 characters."

    # 5. Validate Image URL
    if not image_url:
        errors['image_url'] = "Image URL is required."
    elif not is_valid_url(image_url):
        errors['image_url'] = "Please provide a valid HTTP or HTTPS URL (e.g., https://example.com/avatar.png)."

    # If there are validation errors, return them with 400 Bad Request
    if errors:
        return jsonify({
            "status": "error",
            "errors": errors
        }), 400

    # Create new profile document
    new_profile = {
        "name": name,
        "bio": bio,
        "image_url": image_url,
        "role": role,
        "location": location
    }

    try:
        # Save to MongoDB
        result = profiles_col.insert_one(new_profile)
        # Add the stringified _id to our data to return to the client
        new_profile['_id'] = str(result.inserted_id)
        
        return jsonify({
            "status": "success",
            "message": "Profile processed and saved to database successfully!",
            "data": new_profile
        }), 201
    except Exception as e:
        return jsonify({
            "status": "error",
            "message": f"Failed to save profile to database: {str(e)}"
        }), 500

@app.route('/api/profiles', methods=['GET'])
def get_profiles():
    # Verify database connection is active
    if profiles_col is None:
        return jsonify({
            "status": "error",
            "message": "Database service is currently unavailable."
        }), 503

    try:
        # Retrieve all profiles from MongoDB (newest first)
        cursor = profiles_col.find().sort('_id', -1)
        profiles_list = [serialize_doc(doc) for doc in cursor]
        
        return jsonify({
            "status": "success",
            "count": len(profiles_list),
            "data": profiles_list
        }), 200
    except Exception as e:
        return jsonify({
            "status": "error",
            "message": f"Failed to retrieve profiles: {str(e)}"
        }), 500

@app.route('/api/upload', methods=['POST'])
def upload_image():
    """Accept a multipart/form-data image file, save it, and return a served URL."""
    if 'image' not in request.files:
        return jsonify({"status": "error", "message": "No image file found in request."}), 400

    file = request.files['image']

    if file.filename == '':
        return jsonify({"status": "error", "message": "No file selected."}), 400

    if not allowed_file(file.filename):
        return jsonify({
            "status": "error",
            "message": f"File type not allowed. Please upload: {', '.join(ALLOWED_EXTENSIONS)}"
        }), 400

    # Check file size (read content length header)
    file.seek(0, 2)  # Seek to end
    size_mb = file.tell() / (1024 * 1024)
    file.seek(0)     # Seek back to start
    if size_mb > MAX_FILE_SIZE_MB:
        return jsonify({
            "status": "error",
            "message": f"File too large. Maximum allowed size is {MAX_FILE_SIZE_MB} MB."
        }), 400

    # Generate a unique filename to avoid collisions
    ext = secure_filename(file.filename).rsplit('.', 1)[1].lower()
    unique_filename = f"{uuid.uuid4().hex}.{ext}"
    save_path = os.path.join(UPLOADS_DIR, unique_filename)
    file.save(save_path)

    # Build and return the served image URL
    host = request.host_url.rstrip('/')
    image_url = f"{host}/uploads/{unique_filename}"

    return jsonify({
        "status": "success",
        "image_url": image_url
    }), 200


@app.route('/uploads/<filename>')
def serve_upload(filename):
    """Serve uploaded image files from the uploads directory."""
    return send_from_directory(UPLOADS_DIR, filename)


if __name__ == '__main__':
    # Run the server on port 5000 in debug mode for development
    port = int(os.getenv("PORT", 5000))
    app.run(host='127.0.0.1', port=port, debug=True)

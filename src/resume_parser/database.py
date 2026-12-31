
import os
from pymongo import MongoClient
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Get MongoDB connection string
MONGODB_URI = os.getenv("MONGODB_URI")

if not MONGODB_URI:
    raise ValueError("MONGODB_URI is missing in .env")

# Connect to MongoDB
client = MongoClient(MONGODB_URI)

# Select database
db = client["resume_parser_db"]

# Existing collections
# Existing collections
resume_collection = db["resumes"]
user_collection = db["users"]

# User profile collection
profile_collection = db["profiles"]

# Ensure each user has only one profile
profile_collection.create_index("user_id", unique=True)

# Password reset OTP collection
password_reset_collection = db["password_resets"]

# Ensure email addresses are unique
user_collection.create_index("email", unique=True)

# Automatically delete expired password reset records
password_reset_collection.create_index(
    "expires_at",
    expireAfterSeconds=0
)

# Verify database connection
client.admin.command("ping")

print("MongoDB connected successfully!")

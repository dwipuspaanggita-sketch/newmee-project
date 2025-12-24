from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import List, Optional
from models.admin import AdminCreate, AdminLogin, Admin, AdminResponse, Token
from database import get_db
import os
from datetime import datetime, timedelta
from bson import ObjectId
from passlib.context import CryptContext
import jwt

router = APIRouter(prefix="/api/admin", tags=["admin"])
security = HTTPBearer()

# Get database instance
db = get_db()

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# JWT settings
SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24 hours

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Could not validate credentials")

@router.post("/register", response_model=AdminResponse)
async def register_admin(admin: AdminCreate):
    """
    Register a new admin (for initial setup only)
    """
    try:
        # Check if admin already exists
        existing = await db.admin_users.find_one({"email": admin.email})
        if existing:
            raise HTTPException(status_code=400, detail="Admin dengan email ini sudah terdaftar")
        
        # Hash password
        hashed_password = hash_password(admin.password)
        
        admin_dict = {
            "username": admin.username,
            "email": admin.email,
            "password": hashed_password,
            "role": admin.role,
            "createdAt": datetime.utcnow()
        }
        
        result = await db.admin_users.insert_one(admin_dict)
        
        return AdminResponse(
            id=str(result.inserted_id),
            username=admin.username,
            email=admin.email,
            role=admin.role
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Terjadi kesalahan: {str(e)}")

@router.post("/login", response_model=Token)
async def login_admin(credentials: AdminLogin):
    """
    Admin login
    """
    try:
        # Find admin by email
        admin = await db.admin_users.find_one({"email": credentials.email})
        if not admin:
            raise HTTPException(status_code=401, detail="Email atau password salah")
        
        # Verify password
        if not verify_password(credentials.password, admin["password"]):
            raise HTTPException(status_code=401, detail="Email atau password salah")
        
        # Update last login
        await db.admin_users.update_one(
            {"_id": admin["_id"]},
            {"$set": {"lastLogin": datetime.utcnow()}}
        )
        
        # Create access token
        access_token = create_access_token(data={"sub": admin["email"], "role": admin["role"]})
        
        return Token(
            access_token=access_token,
            user=AdminResponse(
                id=str(admin["_id"]),
                username=admin["username"],
                email=admin["email"],
                role=admin["role"]
            )
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Terjadi kesalahan: {str(e)}")

@router.get("/dashboard/stats", response_model=dict)
async def get_dashboard_stats(token_data: dict = Depends(verify_token)):
    """
    Get dashboard statistics
    """
    try:
        # Get counts
        total_registrations = await db.registrations.count_documents({})
        pending_registrations = await db.registrations.count_documents({"testStatus": "pending"})
        total_contacts = await db.contacts.count_documents({})
        new_contacts = await db.contacts.count_documents({"status": "new"})
        total_institutions = await db.institutions.count_documents({})
        pending_institutions = await db.institutions.count_documents({"status": "inquiry"})
        
        # Get recent registrations (optimized with projections)
        recent_registrations = await db.registrations.find(
            {}, 
            {"name": 1, "email": 1, "testStatus": 1, "registrationDate": 1}
        ).sort("registrationDate", -1).limit(5).to_list(5)
        for reg in recent_registrations:
            reg["_id"] = str(reg["_id"])
        
        # Get recent contacts (optimized with projections)
        recent_contacts = await db.contacts.find(
            {}, 
            {"name": 1, "email": 1, "message": 1, "status": 1, "submittedAt": 1}
        ).sort("submittedAt", -1).limit(5).to_list(5)
        for contact in recent_contacts:
            contact["_id"] = str(contact["_id"])
        
        return {
            "registrations": {
                "total": total_registrations,
                "pending": pending_registrations,
                "recent": recent_registrations
            },
            "contacts": {
                "total": total_contacts,
                "new": new_contacts,
                "recent": recent_contacts
            },
            "institutions": {
                "total": total_institutions,
                "pending": pending_institutions
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Terjadi kesalahan: {str(e)}")

@router.get("/me", response_model=AdminResponse)
async def get_current_admin(token_data: dict = Depends(verify_token)):
    """
    Get current admin info
    """
    try:
        admin = await db.admin_users.find_one({"email": token_data["sub"]})
        if not admin:
            raise HTTPException(status_code=404, detail="Admin tidak ditemukan")
        
        return AdminResponse(
            id=str(admin["_id"]),
            username=admin["username"],
            email=admin["email"],
            role=admin["role"]
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Terjadi kesalahan: {str(e)}")
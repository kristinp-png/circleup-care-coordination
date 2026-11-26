from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

security = HTTPBearer()
JWT_SECRET = os.environ.get('JWT_SECRET', '')
if len(JWT_SECRET) < 32 or JWT_SECRET == 'your-secret-key-change-this':
    raise RuntimeError('Set JWT_SECRET to a randomly generated secret of at least 32 characters')
JWT_ALGORITHM = 'HS256'

# ========== MODELS ==========

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    role: str  # 'patient' or 'care_partner'
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Circle(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: Optional[str] = None
    created_by: str  # user_id
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class CircleCreate(BaseModel):
    name: str
    description: Optional[str] = None

class Member(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    circle_id: str
    user_id: str
    ring_level: str  # 'inner', 'middle', 'outer'
    permissions: Dict[str, str]  # {'feed': 'read_write', 'tasks': 'assign', etc}
    joined_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class MemberCreate(BaseModel):
    circle_id: str
    user_email: EmailStr
    ring_level: str
    permissions: Optional[Dict[str, str]] = None

class Post(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    circle_id: str
    user_id: str
    content: str
    post_type: str  # 'need', 'support', 'update'
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class PostCreate(BaseModel):
    circle_id: str
    content: str
    post_type: str

class Task(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    circle_id: str
    title: str
    description: Optional[str] = None
    assigned_to: Optional[str] = None  # user_id
    created_by: str  # user_id
    status: str = 'pending'  # 'pending', 'completed'
    due_date: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class TaskCreate(BaseModel):
    circle_id: str
    title: str
    description: Optional[str] = None
    assigned_to: Optional[str] = None
    due_date: Optional[str] = None

class TaskUpdate(BaseModel):
    status: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None
    assigned_to: Optional[str] = None
    due_date: Optional[str] = None

class Reflection(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    circle_id: Optional[str] = None
    content: str
    is_private: bool = True
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class ReflectionCreate(BaseModel):
    circle_id: Optional[str] = None
    content: str
    is_private: bool = True

class Resource(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    content: str
    category: str  # 'ring_theory', 'self_care', 'communication', etc
    ring_level: Optional[str] = None  # if specific to ring level
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class ResourceCreate(BaseModel):
    title: str
    content: str
    category: str
    ring_level: Optional[str] = None

class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    circle_id: Optional[str] = None
    title: str
    message: str
    type: str  # 'post', 'task', 'member_added', etc
    is_read: bool = False
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class NotificationPreference(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    push_enabled: bool = True
    post_notifications: bool = True
    task_notifications: bool = True
    member_notifications: bool = True

class Invitation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    circle_id: str
    invited_email: EmailStr
    invited_by: str  # user_id
    ring_level: str
    permissions: Dict[str, str]
    status: str = 'pending'  # 'pending', 'accepted', 'declined'
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class InvitationCreate(BaseModel):
    circle_id: str
    invited_email: EmailStr
    ring_level: str
    permissions: Optional[Dict[str, str]] = None

class CarePulse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    circle_id: str
    mood: int  # 1-5 scale
    note: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class CarePulseCreate(BaseModel):
    circle_id: str
    mood: int
    note: Optional[str] = None

class AISuggestionRequest(BaseModel):
    context: str
    ring_level: str
    type: str  # 'care_suggestion', 'resource_recommendation'

class Integration(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    circle_id: str
    integration_type: str  # 'meal_delivery', 'transportation', 'pharmacy'
    service_name: str  # 'ubereats', 'doordash', 'grubhub', etc
    config: Dict[str, Any]  # API keys, preferences, etc
    is_enabled: bool = True
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class IntegrationCreate(BaseModel):
    circle_id: str
    integration_type: str
    service_name: str
    config: Dict[str, Any]

class MealOrder(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    circle_id: str
    integration_id: str
    ordered_by: str  # user_id
    delivery_address: str
    delivery_time: Optional[str] = None
    notes: Optional[str] = None
    status: str = 'pending'  # 'pending', 'confirmed', 'delivered', 'cancelled'
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class MealOrderCreate(BaseModel):
    circle_id: str
    integration_id: str
    delivery_address: str
    delivery_time: Optional[str] = None
    notes: Optional[str] = None

class MedicalProvider(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    circle_id: str
    provider_type: str  # 'primary_care', 'specialist', 'pharmacy', 'hospital', 'therapist', 'other'
    name: str
    specialty: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[EmailStr] = None
    address: Optional[str] = None
    notes: Optional[str] = None
    added_by: str  # user_id
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class MedicalProviderCreate(BaseModel):
    circle_id: str
    provider_type: str
    name: str
    specialty: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[EmailStr] = None
    address: Optional[str] = None
    notes: Optional[str] = None

class CalendarEvent(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    circle_id: str
    title: str
    description: Optional[str] = None
    event_type: str  # 'appointment', 'medication', 'task', 'reminder', 'other'
    start_time: str  # ISO datetime
    end_time: Optional[str] = None  # ISO datetime
    location: Optional[str] = None
    attendees: List[str] = []  # user_ids
    all_day: bool = False
    recurrence: Optional[str] = None  # 'daily', 'weekly', 'monthly'
    created_by: str  # user_id
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class CalendarEventCreate(BaseModel):
    circle_id: str
    title: str
    description: Optional[str] = None
    event_type: str
    start_time: str
    end_time: Optional[str] = None
    location: Optional[str] = None
    attendees: Optional[List[str]] = []
    all_day: bool = False
    recurrence: Optional[str] = None

class PushSubscription(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    subscription_data: Dict[str, Any]  # Push subscription object
    device_info: Optional[str] = None
    is_active: bool = True
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class PushSubscriptionCreate(BaseModel):
    subscription_data: Dict[str, Any]
    device_info: Optional[str] = None

class EmergencyPlan(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    circle_id: str
    emergency_contacts: List[Dict[str, str]] = []  # [{"name": "", "relationship": "", "phone": "", "email": ""}]
    medical_conditions: Optional[str] = None
    allergies: Optional[str] = None
    current_medications: Optional[str] = None
    insurance_info: Optional[str] = None
    preferred_hospital: Optional[str] = None
    primary_care_doctor: Optional[str] = None
    action_steps: Optional[str] = None  # Step by step emergency response
    important_documents: Optional[str] = None  # Location of documents
    special_instructions: Optional[str] = None
    last_updated_by: str  # user_id
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class EmergencyPlanCreate(BaseModel):
    circle_id: str
    emergency_contacts: Optional[List[Dict[str, str]]] = []
    medical_conditions: Optional[str] = None
    allergies: Optional[str] = None
    current_medications: Optional[str] = None
    insurance_info: Optional[str] = None
    preferred_hospital: Optional[str] = None
    primary_care_doctor: Optional[str] = None
    action_steps: Optional[str] = None
    important_documents: Optional[str] = None
    special_instructions: Optional[str] = None

class EmergencyPlanUpdate(BaseModel):
    emergency_contacts: Optional[List[Dict[str, str]]] = None
    medical_conditions: Optional[str] = None
    allergies: Optional[str] = None
    current_medications: Optional[str] = None
    insurance_info: Optional[str] = None
    preferred_hospital: Optional[str] = None
    primary_care_doctor: Optional[str] = None
    action_steps: Optional[str] = None
    important_documents: Optional[str] = None
    special_instructions: Optional[str] = None

class SupportiveNote(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    circle_id: str
    to_user_id: str  # Who the note is for
    from_user_id: str  # Who wrote it
    content: str
    is_anonymous: bool = False
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class SupportiveNoteCreate(BaseModel):
    circle_id: str
    to_user_id: str
    content: str
    is_anonymous: bool = False

# ========== HELPER FUNCTIONS ==========

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    if len(password.encode('utf-8')) > 72:
        return False
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str) -> str:
    payload = {
        'user_id': user_id,
        'email': email,
        'exp': datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({'id': payload['user_id']}, {'_id': 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ========== AUTH ENDPOINTS ==========

@api_router.post("/auth/signup")
async def signup(input: UserCreate):
    if not 12 <= len(input.password.encode('utf-8')) <= 72:
        raise HTTPException(status_code=400, detail="Password must be 12–72 UTF-8 bytes")
    if input.role not in {'patient', 'care_partner'}:
        raise HTTPException(status_code=400, detail="Invalid role")
    existing = await db.users.find_one({'email': input.email}, {'_id': 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_obj = User(
        email=input.email,
        name=input.name,
        role=input.role
    )
    user_dict = user_obj.model_dump()
    user_dict['password'] = hash_password(input.password)
    
    await db.users.insert_one(user_dict)
    
    token = create_token(user_obj.id, user_obj.email)
    
    # Create default notification preferences
    pref = NotificationPreference(user_id=user_obj.id)
    await db.notification_preferences.insert_one(pref.model_dump())
    
    return {'token': token, 'user': user_obj}

@api_router.post("/auth/login")
async def login(input: UserLogin):
    user = await db.users.find_one({'email': input.email}, {'_id': 0})
    if not user or not verify_password(input.password, user['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user['id'], user['email'])
    
    user_obj = User(**{k: v for k, v in user.items() if k != 'password'})
    return {'token': token, 'user': user_obj}

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return User(**{k: v for k, v in current_user.items() if k != 'password'})

# ========== CIRCLE ENDPOINTS ==========

@api_router.post("/circles", response_model=Circle)
async def create_circle(input: CircleCreate, current_user: dict = Depends(get_current_user)):
    circle = Circle(
        name=input.name,
        description=input.description,
        created_by=current_user['id']
    )
    await db.circles.insert_one(circle.model_dump())
    
    # Add creator as inner ring member
    default_permissions = {
        'feed': 'read_write',
        'tasks': 'full',
        'calendar': 'full',
        'resources': 'full',
        'reflection': 'private'
    }
    member = Member(
        circle_id=circle.id,
        user_id=current_user['id'],
        ring_level='inner',
        permissions=default_permissions
    )
    await db.members.insert_one(member.model_dump())
    
    return circle

@api_router.get("/circles", response_model=List[Circle])
async def get_circles(current_user: dict = Depends(get_current_user)):
    member_docs = await db.members.find({'user_id': current_user['id']}, {'_id': 0}).to_list(1000)
    circle_ids = [m['circle_id'] for m in member_docs]
    circles = await db.circles.find({'id': {'$in': circle_ids}}, {'_id': 0}).to_list(1000)
    return circles

@api_router.get("/circles/{circle_id}", response_model=Circle)
async def get_circle(circle_id: str, current_user: dict = Depends(get_current_user)):
    circle = await db.circles.find_one({'id': circle_id}, {'_id': 0})
    if not circle:
        raise HTTPException(status_code=404, detail="Circle not found")
    
    # Verify membership
    member = await db.members.find_one({'circle_id': circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not member:
        raise HTTPException(status_code=403, detail="Not a member of this circle")
    
    return Circle(**circle)

@api_router.put("/circles/{circle_id}", response_model=Circle)
async def update_circle(circle_id: str, name: Optional[str] = None, description: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    circle = await db.circles.find_one({'id': circle_id}, {'_id': 0})
    if not circle:
        raise HTTPException(status_code=404, detail="Circle not found")
    
    # Only circle creator or inner ring can edit
    member = await db.members.find_one({'circle_id': circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not member or (circle['created_by'] != current_user['id'] and member['ring_level'] != 'inner'):
        raise HTTPException(status_code=403, detail="Not authorized to edit this circle")
    
    update_dict = {}
    if name:
        update_dict['name'] = name
    if description is not None:
        update_dict['description'] = description
    
    if update_dict:
        await db.circles.update_one({'id': circle_id}, {'$set': update_dict})
        circle.update(update_dict)
    
    return Circle(**circle)

@api_router.delete("/circles/{circle_id}")
async def delete_circle(circle_id: str, current_user: dict = Depends(get_current_user)):
    circle = await db.circles.find_one({'id': circle_id}, {'_id': 0})
    if not circle:
        raise HTTPException(status_code=404, detail="Circle not found")
    
    # Only circle creator can delete
    if circle['created_by'] != current_user['id']:
        raise HTTPException(status_code=403, detail="Only the circle creator can delete it")
    
    # Delete all related data
    await db.circles.delete_one({'id': circle_id})
    await db.members.delete_many({'circle_id': circle_id})
    await db.posts.delete_many({'circle_id': circle_id})
    await db.tasks.delete_many({'circle_id': circle_id})
    await db.care_pulses.delete_many({'circle_id': circle_id})
    await db.invitations.delete_many({'circle_id': circle_id})
    await db.notifications.delete_many({'circle_id': circle_id})
    
    return {'message': 'Circle deleted successfully'}

# ========== INVITATION ENDPOINTS ==========

@api_router.post("/invitations", response_model=Invitation)
async def send_invitation(input: InvitationCreate, current_user: dict = Depends(get_current_user)):
    # Check if current user is authorized (middle or inner ring)
    current_member = await db.members.find_one({'circle_id': input.circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not current_member or current_member['ring_level'] not in ['inner', 'middle']:
        raise HTTPException(status_code=403, detail="Not authorized to send invitations")
    
    # Check if user already exists and is a member
    existing_user = await db.users.find_one({'email': input.invited_email}, {'_id': 0})
    if existing_user:
        existing_member = await db.members.find_one({'circle_id': input.circle_id, 'user_id': existing_user['id']}, {'_id': 0})
        if existing_member:
            raise HTTPException(status_code=400, detail="User is already a member of this circle")
    
    # Check if invitation already sent
    existing_invitation = await db.invitations.find_one({
        'circle_id': input.circle_id, 
        'invited_email': input.invited_email, 
        'status': 'pending'
    }, {'_id': 0})
    if existing_invitation:
        raise HTTPException(status_code=400, detail="Invitation already sent to this email")
    
    # Default permissions based on ring level
    if not input.permissions:
        if input.ring_level == 'inner':
            permissions = {'feed': 'read_write', 'tasks': 'full', 'calendar': 'full', 'resources': 'full', 'reflection': 'private'}
        elif input.ring_level == 'middle':
            permissions = {'feed': 'read_write', 'tasks': 'assign', 'calendar': 'full', 'resources': 'full', 'reflection': 'excerpt'}
        else:  # outer
            permissions = {'feed': 'read', 'tasks': 'complete', 'calendar': 'view', 'resources': 'limited', 'reflection': 'none'}
    else:
        permissions = input.permissions
    
    invitation = Invitation(
        circle_id=input.circle_id,
        invited_email=input.invited_email,
        invited_by=current_user['id'],
        ring_level=input.ring_level,
        permissions=permissions
    )
    await db.invitations.insert_one(invitation.model_dump())
    
    # If user exists, send notification
    if existing_user:
        circle = await db.circles.find_one({'id': input.circle_id}, {'_id': 0})
        notification = Notification(
            user_id=existing_user['id'],
            circle_id=input.circle_id,
            title="Circle Invitation",
            message=f"You've been invited to join {circle.get('name', 'a care circle')} as {input.ring_level} circle member",
            type='invitation'
        )
        await db.notifications.insert_one(notification.model_dump())
    
    return invitation

@api_router.get("/invitations/pending", response_model=List[Dict[str, Any]])
async def get_pending_invitations(current_user: dict = Depends(get_current_user)):
    invitations = await db.invitations.find({
        'invited_email': current_user['email'], 
        'status': 'pending'
    }, {'_id': 0}).to_list(1000)
    
    # Enrich with circle and inviter data
    result = []
    for invitation in invitations:
        circle = await db.circles.find_one({'id': invitation['circle_id']}, {'_id': 0})
        inviter = await db.users.find_one({'id': invitation['invited_by']}, {'_id': 0, 'password': 0})
        if circle and inviter:
            result.append({
                **invitation,
                'circle': circle,
                'inviter': inviter
            })
    
    return result

@api_router.get("/circles/{circle_id}/invitations", response_model=List[Invitation])
async def get_circle_invitations(circle_id: str, current_user: dict = Depends(get_current_user)):
    # Verify membership
    member = await db.members.find_one({'circle_id': circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not member or member['ring_level'] not in ['inner', 'middle']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    invitations = await db.invitations.find({'circle_id': circle_id}, {'_id': 0}).to_list(1000)
    return invitations

@api_router.put("/invitations/{invitation_id}/accept")
async def accept_invitation(invitation_id: str, current_user: dict = Depends(get_current_user)):
    invitation = await db.invitations.find_one({'id': invitation_id, 'invited_email': current_user['email']}, {'_id': 0})
    if not invitation:
        raise HTTPException(status_code=404, detail="Invitation not found")
    
    if invitation['status'] != 'pending':
        raise HTTPException(status_code=400, detail="Invitation already processed")
    
    # Check if already a member
    existing = await db.members.find_one({'circle_id': invitation['circle_id'], 'user_id': current_user['id']}, {'_id': 0})
    if existing:
        # Update invitation status but don't add duplicate member
        await db.invitations.update_one({'id': invitation_id}, {'$set': {'status': 'accepted'}})
        return {'message': 'Already a member of this circle'}
    
    # Add as member
    member = Member(
        circle_id=invitation['circle_id'],
        user_id=current_user['id'],
        ring_level=invitation['ring_level'],
        permissions=invitation['permissions']
    )
    await db.members.insert_one(member.model_dump())
    
    # Update invitation status
    await db.invitations.update_one({'id': invitation_id}, {'$set': {'status': 'accepted'}})
    
    # Notify inviter
    circle = await db.circles.find_one({'id': invitation['circle_id']}, {'_id': 0})
    notification = Notification(
        user_id=invitation['invited_by'],
        circle_id=invitation['circle_id'],
        title="Invitation Accepted",
        message=f"{current_user['name']} accepted your invitation to join {circle.get('name', 'the circle')}",
        type='member_added'
    )
    await db.notifications.insert_one(notification.model_dump())
    
    return {'message': 'Invitation accepted successfully'}

@api_router.put("/invitations/{invitation_id}/decline")
async def decline_invitation(invitation_id: str, current_user: dict = Depends(get_current_user)):
    invitation = await db.invitations.find_one({'id': invitation_id, 'invited_email': current_user['email']}, {'_id': 0})
    if not invitation:
        raise HTTPException(status_code=404, detail="Invitation not found")
    
    if invitation['status'] != 'pending':
        raise HTTPException(status_code=400, detail="Invitation already processed")
    
    await db.invitations.update_one({'id': invitation_id}, {'$set': {'status': 'declined'}})
    
    return {'message': 'Invitation declined'}

# ========== MEMBER ENDPOINTS ==========

@api_router.post("/members", response_model=Member)
async def add_member(input: MemberCreate, current_user: dict = Depends(get_current_user)):
    # Check if current user is authorized (middle or inner ring)
    current_member = await db.members.find_one({'circle_id': input.circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not current_member or current_member['ring_level'] not in ['inner', 'middle']:
        raise HTTPException(status_code=403, detail="Not authorized to add members")
    
    # Find user by email
    target_user = await db.users.find_one({'email': input.user_email}, {'_id': 0})
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found. Please send an invitation instead.")
    
    # Check if already a member
    existing = await db.members.find_one({'circle_id': input.circle_id, 'user_id': target_user['id']}, {'_id': 0})
    if existing:
        raise HTTPException(status_code=400, detail="User is already a member")
    
    # Default permissions based on ring level
    if not input.permissions:
        if input.ring_level == 'inner':
            permissions = {'feed': 'read_write', 'tasks': 'full', 'calendar': 'full', 'resources': 'full', 'reflection': 'private'}
        elif input.ring_level == 'middle':
            permissions = {'feed': 'read_write', 'tasks': 'assign', 'calendar': 'full', 'resources': 'full', 'reflection': 'excerpt'}
        else:  # outer
            permissions = {'feed': 'read', 'tasks': 'complete', 'calendar': 'view', 'resources': 'limited', 'reflection': 'none'}
    else:
        permissions = input.permissions
    
    member = Member(
        circle_id=input.circle_id,
        user_id=target_user['id'],
        ring_level=input.ring_level,
        permissions=permissions
    )
    await db.members.insert_one(member.model_dump())
    
    # Create notification
    notification = Notification(
        user_id=target_user['id'],
        circle_id=input.circle_id,
        title="Added to Circle",
        message=f"You've been added to a care circle as {input.ring_level} circle member",
        type='member_added'
    )
    await db.notifications.insert_one(notification.model_dump())
    
    return member

@api_router.get("/circles/{circle_id}/members", response_model=List[Dict[str, Any]])
async def get_circle_members(circle_id: str, current_user: dict = Depends(get_current_user)):
    # Verify membership
    current_member = await db.members.find_one({'circle_id': circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not current_member:
        raise HTTPException(status_code=403, detail="Not a member of this circle")
    
    members = await db.members.find({'circle_id': circle_id}, {'_id': 0}).to_list(1000)
    
    # Enrich with user data
    result = []
    for member in members:
        user = await db.users.find_one({'id': member['user_id']}, {'_id': 0, 'password': 0})
        if user:
            result.append({
                **member,
                'user': user
            })
    
    return result

@api_router.put("/members/{member_id}")
async def update_member(member_id: str, ring_level: Optional[str] = None, permissions: Optional[Dict[str, str]] = None, current_user: dict = Depends(get_current_user)):
    member = await db.members.find_one({'id': member_id}, {'_id': 0})
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    
    # Check authorization
    current_member = await db.members.find_one({'circle_id': member['circle_id'], 'user_id': current_user['id']}, {'_id': 0})
    if not current_member or current_member['ring_level'] not in ['inner', 'middle']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    update_dict = {}
    if ring_level:
        update_dict['ring_level'] = ring_level
    if permissions:
        update_dict['permissions'] = permissions
    
    await db.members.update_one({'id': member_id}, {'$set': update_dict})
    
    return {'message': 'Member updated successfully'}

@api_router.delete("/members/{member_id}")
async def remove_member(member_id: str, current_user: dict = Depends(get_current_user)):
    member = await db.members.find_one({'id': member_id}, {'_id': 0})
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    
    # Get circle to check creator
    circle = await db.circles.find_one({'id': member['circle_id']}, {'_id': 0})
    if not circle:
        raise HTTPException(status_code=404, detail="Circle not found")
    
    # Check authorization - only creator or inner ring can remove members
    current_member = await db.members.find_one({'circle_id': member['circle_id'], 'user_id': current_user['id']}, {'_id': 0})
    if not current_member:
        raise HTTPException(status_code=403, detail="Not a member of this circle")
    
    # Can't remove circle creator
    if member['user_id'] == circle['created_by']:
        raise HTTPException(status_code=403, detail="Cannot remove circle creator")
    
    # Only creator or inner ring can remove
    if circle['created_by'] != current_user['id'] and current_member['ring_level'] != 'inner':
        raise HTTPException(status_code=403, detail="Not authorized to remove members")
    
    # Remove member
    await db.members.delete_one({'id': member_id})
    
    # Notify removed user
    notification = Notification(
        user_id=member['user_id'],
        circle_id=member['circle_id'],
        title="Removed from Circle",
        message=f"You have been removed from {circle.get('name', 'a care circle')}",
        type='member_removed'
    )
    await db.notifications.insert_one(notification.model_dump())
    
    return {'message': 'Member removed successfully'}

# ========== FEED/POST ENDPOINTS ==========

@api_router.post("/posts", response_model=Post)
async def create_post(input: PostCreate, current_user: dict = Depends(get_current_user)):
    # Verify membership and permissions
    member = await db.members.find_one({'circle_id': input.circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not member:
        raise HTTPException(status_code=403, detail="Not a member of this circle")
    
    if member['permissions'].get('feed') not in ['read_write', 'write']:
        raise HTTPException(status_code=403, detail="No permission to post")
    
    post = Post(
        circle_id=input.circle_id,
        user_id=current_user['id'],
        content=input.content,
        post_type=input.post_type
    )
    await db.posts.insert_one(post.model_dump())
    
    # Notify members based on ring theory
    members = await db.members.find({'circle_id': input.circle_id}, {'_id': 0}).to_list(1000)
    for m in members:
        if m['user_id'] != current_user['id']:
            # Ring-aware notifications
            should_notify = False
            if member['ring_level'] == 'inner':
                # Inner ring posts notify middle ring
                if m['ring_level'] == 'middle':
                    should_notify = True
            elif member['ring_level'] == 'middle':
                # Middle ring posts notify inner and selected middle
                if m['ring_level'] in ['inner', 'middle']:
                    should_notify = True
            
            if should_notify:
                notification = Notification(
                    user_id=m['user_id'],
                    circle_id=input.circle_id,
                    title="New Post",
                    message=f"New {input.post_type} post in your circle",
                    type='post'
                )
                await db.notifications.insert_one(notification.model_dump())
    
    return post

@api_router.get("/circles/{circle_id}/posts", response_model=List[Dict[str, Any]])
async def get_circle_posts(circle_id: str, current_user: dict = Depends(get_current_user)):
    # Verify membership
    member = await db.members.find_one({'circle_id': circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not member:
        raise HTTPException(status_code=403, detail="Not a member of this circle")
    
    posts = await db.posts.find({'circle_id': circle_id}, {'_id': 0}).sort('created_at', -1).to_list(1000)
    
    # Enrich with user data
    result = []
    for post in posts:
        user = await db.users.find_one({'id': post['user_id']}, {'_id': 0, 'password': 0})
        if user:
            result.append({
                **post,
                'user': user
            })
    
    return result

# ========== TASK ENDPOINTS ==========

@api_router.post("/tasks", response_model=Task)
async def create_task(input: TaskCreate, current_user: dict = Depends(get_current_user)):
    # Verify permissions
    member = await db.members.find_one({'circle_id': input.circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not member:
        raise HTTPException(status_code=403, detail="Not a member of this circle")
    
    if member['permissions'].get('tasks') not in ['full', 'assign']:
        raise HTTPException(status_code=403, detail="No permission to create tasks")
    
    task = Task(
        circle_id=input.circle_id,
        title=input.title,
        description=input.description,
        assigned_to=input.assigned_to,
        created_by=current_user['id'],
        due_date=input.due_date
    )
    await db.tasks.insert_one(task.model_dump())
    
    # Notify assigned user
    if input.assigned_to:
        notification = Notification(
            user_id=input.assigned_to,
            circle_id=input.circle_id,
            title="Task Assigned",
            message=f"You've been assigned a new task: {input.title}",
            type='task'
        )
        await db.notifications.insert_one(notification.model_dump())
    
    return task

@api_router.get("/circles/{circle_id}/tasks", response_model=List[Task])
async def get_circle_tasks(circle_id: str, current_user: dict = Depends(get_current_user)):
    # Verify membership
    member = await db.members.find_one({'circle_id': circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not member:
        raise HTTPException(status_code=403, detail="Not a member of this circle")
    
    tasks = await db.tasks.find({'circle_id': circle_id}, {'_id': 0}).to_list(1000)
    return tasks

@api_router.put("/tasks/{task_id}")
async def update_task(task_id: str, input: TaskUpdate, current_user: dict = Depends(get_current_user)):
    task = await db.tasks.find_one({'id': task_id}, {'_id': 0})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    # Verify permissions
    member = await db.members.find_one({'circle_id': task['circle_id'], 'user_id': current_user['id']}, {'_id': 0})
    if not member:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    update_dict = {k: v for k, v in input.model_dump().items() if v is not None}
    
    if update_dict:
        await db.tasks.update_one({'id': task_id}, {'$set': update_dict})
    
    return {'message': 'Task updated successfully'}

# ========== REFLECTION ENDPOINTS ==========

@api_router.post("/reflections", response_model=Reflection)
async def create_reflection(input: ReflectionCreate, current_user: dict = Depends(get_current_user)):
    reflection = Reflection(
        user_id=current_user['id'],
        circle_id=input.circle_id,
        content=input.content,
        is_private=input.is_private
    )
    await db.reflections.insert_one(reflection.model_dump())
    return reflection

@api_router.get("/reflections", response_model=List[Reflection])
async def get_reflections(circle_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {'user_id': current_user['id']}
    if circle_id:
        query['circle_id'] = circle_id
    
    reflections = await db.reflections.find(query, {'_id': 0}).to_list(1000)
    return reflections

# ========== RESOURCE ENDPOINTS ==========

@api_router.post("/resources", response_model=Resource)
async def create_resource(input: ResourceCreate, current_user: dict = Depends(get_current_user)):
    resource = Resource(**input.model_dump())
    await db.resources.insert_one(resource.model_dump())
    return resource

@api_router.get("/resources", response_model=List[Resource])
async def get_resources(category: Optional[str] = None, ring_level: Optional[str] = None):
    query = {}
    if category:
        query['category'] = category
    if ring_level:
        query['$or'] = [{'ring_level': ring_level}, {'ring_level': None}]
    
    resources = await db.resources.find(query, {'_id': 0}).to_list(1000)
    return resources

# ========== NOTIFICATION ENDPOINTS ==========

@api_router.get("/notifications", response_model=List[Notification])
async def get_notifications(current_user: dict = Depends(get_current_user)):
    notifications = await db.notifications.find({'user_id': current_user['id']}, {'_id': 0}).sort('created_at', -1).to_list(1000)
    return notifications

@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user: dict = Depends(get_current_user)):
    await db.notifications.update_one({'id': notification_id, 'user_id': current_user['id']}, {'$set': {'is_read': True}})
    return {'message': 'Notification marked as read'}

@api_router.get("/notifications/preferences")
async def get_notification_preferences(current_user: dict = Depends(get_current_user)):
    prefs = await db.notification_preferences.find_one({'user_id': current_user['id']}, {'_id': 0})
    if not prefs:
        prefs = NotificationPreference(user_id=current_user['id'])
        await db.notification_preferences.insert_one(prefs.model_dump())
    return prefs

@api_router.put("/notifications/preferences")
async def update_notification_preferences(preferences: Dict[str, bool], current_user: dict = Depends(get_current_user)):
    await db.notification_preferences.update_one(
        {'user_id': current_user['id']},
        {'$set': preferences},
        upsert=True
    )
    return {'message': 'Preferences updated'}

# ========== CARE PULSE ENDPOINTS ==========

@api_router.post("/care-pulse", response_model=CarePulse)
async def create_care_pulse(input: CarePulseCreate, current_user: dict = Depends(get_current_user)):
    pulse = CarePulse(
        user_id=current_user['id'],
        circle_id=input.circle_id,
        mood=input.mood,
        note=input.note
    )
    await db.care_pulses.insert_one(pulse.model_dump())
    return pulse

@api_router.get("/circles/{circle_id}/care-pulse")
async def get_care_pulse(circle_id: str, current_user: dict = Depends(get_current_user)):
    # Verify membership
    member = await db.members.find_one({'circle_id': circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not member:
        raise HTTPException(status_code=403, detail="Not a member of this circle")
    
    # Get recent pulses
    pulses = await db.care_pulses.find({'circle_id': circle_id}, {'_id': 0}).sort('created_at', -1).limit(10).to_list(10)
    
    # Enrich with user data
    result = []
    for pulse in pulses:
        user = await db.users.find_one({'id': pulse['user_id']}, {'_id': 0, 'password': 0})
        if user:
            result.append({
                **pulse,
                'user': user
            })
    
    return result

# ========== SUPPORTIVE NOTES ENDPOINTS ==========

@api_router.post("/supportive-notes", response_model=SupportiveNote)
async def create_supportive_note(input: SupportiveNoteCreate, current_user: dict = Depends(get_current_user)):
    # Verify membership
    member = await db.members.find_one({'circle_id': input.circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not member:
        raise HTTPException(status_code=403, detail="Not a member of this circle")
    
    note = SupportiveNote(
        **input.model_dump(),
        from_user_id=current_user['id']
    )
    await db.supportive_notes.insert_one(note.model_dump())
    
    # Notify the recipient (unless anonymous and they prefer not to be notified)
    if input.to_user_id != current_user['id']:
        notification = Notification(
            user_id=input.to_user_id,
            circle_id=input.circle_id,
            title="Supportive Note",
            message=f"Someone left you a supportive message" if input.is_anonymous else f"{current_user['name']} left you a supportive message",
            type='supportive_note'
        )
        await db.notifications.insert_one(notification.model_dump())
    
    return note

@api_router.get("/circles/{circle_id}/supportive-notes/{user_id}", response_model=List[Dict[str, Any]])
async def get_user_supportive_notes(circle_id: str, user_id: str, current_user: dict = Depends(get_current_user)):
    # Verify membership
    member = await db.members.find_one({'circle_id': circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not member:
        raise HTTPException(status_code=403, detail="Not a member of this circle")
    
    # Can only view notes addressed to yourself or if you're inner/middle circle
    if user_id != current_user['id'] and member['ring_level'] not in ['inner', 'middle']:
        raise HTTPException(status_code=403, detail="Not authorized to view these notes")
    
    notes = await db.supportive_notes.find({
        'circle_id': circle_id,
        'to_user_id': user_id
    }, {'_id': 0}).sort('created_at', -1).to_list(1000)
    
    # Enrich with author data (unless anonymous)
    result = []
    for note in notes:
        if note['is_anonymous']:
            result.append({
                **note,
                'author': {'name': 'Anonymous', 'email': None}
            })
        else:
            author = await db.users.find_one({'id': note['from_user_id']}, {'_id': 0, 'password': 0})
            if author:
                result.append({
                    **note,
                    'author': author
                })
    
    return result

@api_router.delete("/supportive-notes/{note_id}")
async def delete_supportive_note(note_id: str, current_user: dict = Depends(get_current_user)):
    note = await db.supportive_notes.find_one({'id': note_id}, {'_id': 0})
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    
    # Only the recipient or the author can delete
    if note['to_user_id'] != current_user['id'] and note['from_user_id'] != current_user['id']:
        raise HTTPException(status_code=403, detail="Not authorized to delete this note")
    
    await db.supportive_notes.delete_one({'id': note_id})
    
    return {'message': 'Note deleted successfully'}

# ========== INTEGRATION ENDPOINTS ==========

@api_router.post("/integrations", response_model=Integration)
async def create_integration(input: IntegrationCreate, current_user: dict = Depends(get_current_user)):
    # Verify user is member of circle
    member = await db.members.find_one({'circle_id': input.circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not member or member['ring_level'] not in ['inner', 'middle']:
        raise HTTPException(status_code=403, detail="Not authorized to add integrations")
    
    integration = Integration(**input.model_dump())
    await db.integrations.insert_one(integration.model_dump())
    
    return integration

@api_router.get("/circles/{circle_id}/integrations", response_model=List[Integration])
async def get_circle_integrations(circle_id: str, current_user: dict = Depends(get_current_user)):
    # Verify membership
    member = await db.members.find_one({'circle_id': circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not member:
        raise HTTPException(status_code=403, detail="Not a member of this circle")
    
    integrations = await db.integrations.find({'circle_id': circle_id}, {'_id': 0}).to_list(1000)
    return integrations

@api_router.put("/integrations/{integration_id}")
async def update_integration(integration_id: str, config: Optional[Dict[str, Any]] = None, is_enabled: Optional[bool] = None, current_user: dict = Depends(get_current_user)):
    integration = await db.integrations.find_one({'id': integration_id}, {'_id': 0})
    if not integration:
        raise HTTPException(status_code=404, detail="Integration not found")
    
    # Verify authorization
    member = await db.members.find_one({'circle_id': integration['circle_id'], 'user_id': current_user['id']}, {'_id': 0})
    if not member or member['ring_level'] not in ['inner', 'middle']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    update_dict = {}
    if config is not None:
        update_dict['config'] = config
    if is_enabled is not None:
        update_dict['is_enabled'] = is_enabled
    
    if update_dict:
        await db.integrations.update_one({'id': integration_id}, {'$set': update_dict})
    
    return {'message': 'Integration updated successfully'}

@api_router.delete("/integrations/{integration_id}")
async def delete_integration(integration_id: str, current_user: dict = Depends(get_current_user)):
    integration = await db.integrations.find_one({'id': integration_id}, {'_id': 0})
    if not integration:
        raise HTTPException(status_code=404, detail="Integration not found")
    
    # Verify authorization
    member = await db.members.find_one({'circle_id': integration['circle_id'], 'user_id': current_user['id']}, {'_id': 0})
    if not member or member['ring_level'] not in ['inner', 'middle']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.integrations.delete_one({'id': integration_id})
    
    return {'message': 'Integration removed successfully'}

# ========== MEAL ORDER ENDPOINTS ==========

@api_router.post("/meal-orders", response_model=MealOrder)
async def create_meal_order(input: MealOrderCreate, current_user: dict = Depends(get_current_user)):
    # Verify membership
    member = await db.members.find_one({'circle_id': input.circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not member:
        raise HTTPException(status_code=403, detail="Not a member of this circle")
    
    # Verify integration exists and is enabled
    integration = await db.integrations.find_one({'id': input.integration_id, 'is_enabled': True}, {'_id': 0})
    if not integration:
        raise HTTPException(status_code=404, detail="Integration not found or disabled")
    
    meal_order = MealOrder(
        **input.model_dump(),
        ordered_by=current_user['id']
    )
    await db.meal_orders.insert_one(meal_order.model_dump())
    
    # Notify circle members
    members = await db.members.find({'circle_id': input.circle_id}, {'_id': 0}).to_list(1000)
    for m in members:
        if m['user_id'] != current_user['id']:
            notification = Notification(
                user_id=m['user_id'],
                circle_id=input.circle_id,
                title="Meal Scheduled",
                message=f"{current_user['name']} scheduled a meal delivery",
                type='meal_order'
            )
            await db.notifications.insert_one(notification.model_dump())
    
    return meal_order

@api_router.get("/circles/{circle_id}/meal-orders", response_model=List[Dict[str, Any]])
async def get_circle_meal_orders(circle_id: str, current_user: dict = Depends(get_current_user)):
    # Verify membership
    member = await db.members.find_one({'circle_id': circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not member:
        raise HTTPException(status_code=403, detail="Not a member of this circle")
    
    orders = await db.meal_orders.find({'circle_id': circle_id}, {'_id': 0}).sort('created_at', -1).to_list(1000)
    
    # Enrich with user and integration data
    result = []
    for order in orders:
        user = await db.users.find_one({'id': order['ordered_by']}, {'_id': 0, 'password': 0})
        integration = await db.integrations.find_one({'id': order['integration_id']}, {'_id': 0})
        if user and integration:
            result.append({
                **order,
                'user': user,
                'integration': integration
            })
    
    return result

@api_router.put("/meal-orders/{order_id}")
async def update_meal_order(order_id: str, status: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    order = await db.meal_orders.find_one({'id': order_id}, {'_id': 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Verify membership
    member = await db.members.find_one({'circle_id': order['circle_id'], 'user_id': current_user['id']}, {'_id': 0})
    if not member:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    if status:
        await db.meal_orders.update_one({'id': order_id}, {'$set': {'status': status}})
    
    return {'message': 'Order updated successfully'}

# ========== MEDICAL PROVIDER ENDPOINTS ==========

@api_router.post("/medical-providers", response_model=MedicalProvider)
async def add_medical_provider(input: MedicalProviderCreate, current_user: dict = Depends(get_current_user)):
    # Verify membership
    member = await db.members.find_one({'circle_id': input.circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not member or member['ring_level'] not in ['inner', 'middle']:
        raise HTTPException(status_code=403, detail="Not authorized to add providers")
    
    provider = MedicalProvider(
        **input.model_dump(),
        added_by=current_user['id']
    )
    await db.medical_providers.insert_one(provider.model_dump())
    
    return provider

@api_router.get("/circles/{circle_id}/medical-providers", response_model=List[MedicalProvider])
async def get_circle_medical_providers(circle_id: str, current_user: dict = Depends(get_current_user)):
    # Verify membership
    member = await db.members.find_one({'circle_id': circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not member:
        raise HTTPException(status_code=403, detail="Not a member of this circle")
    
    providers = await db.medical_providers.find({'circle_id': circle_id}, {'_id': 0}).to_list(1000)
    return providers

@api_router.put("/medical-providers/{provider_id}")
async def update_medical_provider(
    provider_id: str,
    name: Optional[str] = None,
    specialty: Optional[str] = None,
    phone: Optional[str] = None,
    email: Optional[EmailStr] = None,
    address: Optional[str] = None,
    notes: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    provider = await db.medical_providers.find_one({'id': provider_id}, {'_id': 0})
    if not provider:
        raise HTTPException(status_code=404, detail="Provider not found")
    
    # Verify authorization
    member = await db.members.find_one({'circle_id': provider['circle_id'], 'user_id': current_user['id']}, {'_id': 0})
    if not member or member['ring_level'] not in ['inner', 'middle']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    update_dict = {}
    if name:
        update_dict['name'] = name
    if specialty is not None:
        update_dict['specialty'] = specialty
    if phone is not None:
        update_dict['phone'] = phone
    if email is not None:
        update_dict['email'] = email
    if address is not None:
        update_dict['address'] = address
    if notes is not None:
        update_dict['notes'] = notes
    
    if update_dict:
        await db.medical_providers.update_one({'id': provider_id}, {'$set': update_dict})
    
    return {'message': 'Provider updated successfully'}

@api_router.delete("/medical-providers/{provider_id}")
async def delete_medical_provider(provider_id: str, current_user: dict = Depends(get_current_user)):
    provider = await db.medical_providers.find_one({'id': provider_id}, {'_id': 0})
    if not provider:
        raise HTTPException(status_code=404, detail="Provider not found")
    
    # Verify authorization
    member = await db.members.find_one({'circle_id': provider['circle_id'], 'user_id': current_user['id']}, {'_id': 0})
    if not member or member['ring_level'] not in ['inner', 'middle']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.medical_providers.delete_one({'id': provider_id})
    
    return {'message': 'Provider deleted successfully'}

# ========== CALENDAR EVENT ENDPOINTS ==========

@api_router.post("/calendar-events", response_model=CalendarEvent)
async def create_calendar_event(input: CalendarEventCreate, current_user: dict = Depends(get_current_user)):
    # Verify membership
    member = await db.members.find_one({'circle_id': input.circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not member or member['ring_level'] not in ['inner', 'middle']:
        raise HTTPException(status_code=403, detail="Not authorized to create calendar events")
    
    event = CalendarEvent(
        **input.model_dump(),
        created_by=current_user['id']
    )
    await db.calendar_events.insert_one(event.model_dump())
    
    # Notify attendees
    if input.attendees:
        for attendee_id in input.attendees:
            if attendee_id != current_user['id']:
                notification = Notification(
                    user_id=attendee_id,
                    circle_id=input.circle_id,
                    title="Calendar Event",
                    message=f"{current_user['name']} added you to '{input.title}'",
                    type='calendar'
                )
                await db.notifications.insert_one(notification.model_dump())
    
    return event

@api_router.get("/circles/{circle_id}/calendar-events", response_model=List[Dict[str, Any]])
async def get_circle_calendar_events(
    circle_id: str,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    # Verify membership
    member = await db.members.find_one({'circle_id': circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not member:
        raise HTTPException(status_code=403, detail="Not a member of this circle")
    
    query = {'circle_id': circle_id}
    
    # Optional date filtering
    if start_date and end_date:
        query['start_time'] = {'$gte': start_date, '$lte': end_date}
    
    events = await db.calendar_events.find(query, {'_id': 0}).sort('start_time', 1).to_list(1000)
    
    # Enrich with creator data
    result = []
    for event in events:
        creator = await db.users.find_one({'id': event['created_by']}, {'_id': 0, 'password': 0})
        if creator:
            result.append({
                **event,
                'creator': creator
            })
    
    return result

@api_router.put("/calendar-events/{event_id}")
async def update_calendar_event(
    event_id: str,
    title: Optional[str] = None,
    description: Optional[str] = None,
    start_time: Optional[str] = None,
    end_time: Optional[str] = None,
    location: Optional[str] = None,
    attendees: Optional[List[str]] = None,
    all_day: Optional[bool] = None,
    current_user: dict = Depends(get_current_user)
):
    event = await db.calendar_events.find_one({'id': event_id}, {'_id': 0})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    # Verify authorization
    member = await db.members.find_one({'circle_id': event['circle_id'], 'user_id': current_user['id']}, {'_id': 0})
    if not member or (event['created_by'] != current_user['id'] and member['ring_level'] not in ['inner', 'middle']):
        raise HTTPException(status_code=403, detail="Not authorized")
    
    update_dict = {}
    if title:
        update_dict['title'] = title
    if description is not None:
        update_dict['description'] = description
    if start_time:
        update_dict['start_time'] = start_time
    if end_time is not None:
        update_dict['end_time'] = end_time
    if location is not None:
        update_dict['location'] = location
    if attendees is not None:
        update_dict['attendees'] = attendees
    if all_day is not None:
        update_dict['all_day'] = all_day
    
    if update_dict:
        await db.calendar_events.update_one({'id': event_id}, {'$set': update_dict})
    
    return {'message': 'Event updated successfully'}

@api_router.delete("/calendar-events/{event_id}")
async def delete_calendar_event(event_id: str, current_user: dict = Depends(get_current_user)):
    event = await db.calendar_events.find_one({'id': event_id}, {'_id': 0})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    # Verify authorization
    member = await db.members.find_one({'circle_id': event['circle_id'], 'user_id': current_user['id']}, {'_id': 0})
    if not member or (event['created_by'] != current_user['id'] and member['ring_level'] not in ['inner', 'middle']):
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.calendar_events.delete_one({'id': event_id})
    
    return {'message': 'Event deleted successfully'}

# ========== PUSH SUBSCRIPTION ENDPOINTS ==========

@api_router.post("/push-subscriptions")
async def subscribe_to_push(input: PushSubscriptionCreate, current_user: dict = Depends(get_current_user)):
    # Check if subscription already exists
    existing = await db.push_subscriptions.find_one({
        'user_id': current_user['id'],
        'subscription_data.endpoint': input.subscription_data.get('endpoint')
    }, {'_id': 0})
    
    if existing:
        return {'message': 'Subscription already exists', 'subscription': existing}
    
    subscription = PushSubscription(
        user_id=current_user['id'],
        subscription_data=input.subscription_data,
        device_info=input.device_info
    )
    await db.push_subscriptions.insert_one(subscription.model_dump())
    
    return {'message': 'Push subscription created', 'subscription': subscription}

@api_router.get("/push-subscriptions")
async def get_push_subscriptions(current_user: dict = Depends(get_current_user)):
    subscriptions = await db.push_subscriptions.find({'user_id': current_user['id'], 'is_active': True}, {'_id': 0}).to_list(1000)
    return subscriptions

@api_router.delete("/push-subscriptions/{subscription_id}")
async def unsubscribe_from_push(subscription_id: str, current_user: dict = Depends(get_current_user)):
    subscription = await db.push_subscriptions.find_one({'id': subscription_id, 'user_id': current_user['id']}, {'_id': 0})
    if not subscription:
        raise HTTPException(status_code=404, detail="Subscription not found")
    
    await db.push_subscriptions.update_one({'id': subscription_id}, {'$set': {'is_active': False}})
    
    return {'message': 'Unsubscribed from push notifications'}

@api_router.get("/notifications/unread-count")
async def get_unread_notification_count(current_user: dict = Depends(get_current_user)):
    count = await db.notifications.count_documents({'user_id': current_user['id'], 'is_read': False})
    return {'count': count}

# ========== EMERGENCY PLAN ENDPOINTS ==========

@api_router.post("/emergency-plans", response_model=EmergencyPlan)
async def create_emergency_plan(input: EmergencyPlanCreate, current_user: dict = Depends(get_current_user)):
    # Verify membership and ring level
    member = await db.members.find_one({'circle_id': input.circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not member or member['ring_level'] not in ['inner', 'middle']:
        raise HTTPException(status_code=403, detail="Only inner and middle circle members can create emergency plans")
    
    # Check if plan already exists
    existing = await db.emergency_plans.find_one({'circle_id': input.circle_id}, {'_id': 0})
    if existing:
        raise HTTPException(status_code=400, detail="Emergency plan already exists for this circle. Use update instead.")
    
    plan = EmergencyPlan(
        **input.model_dump(),
        last_updated_by=current_user['id']
    )
    await db.emergency_plans.insert_one(plan.model_dump())
    
    return plan

@api_router.get("/circles/{circle_id}/emergency-plan", response_model=EmergencyPlan)
async def get_emergency_plan(circle_id: str, current_user: dict = Depends(get_current_user)):
    # Verify membership and ring level (inner and middle only)
    member = await db.members.find_one({'circle_id': circle_id, 'user_id': current_user['id']}, {'_id': 0})
    if not member or member['ring_level'] not in ['inner', 'middle']:
        raise HTTPException(status_code=403, detail="Only inner and middle circle members can view emergency plans")
    
    plan = await db.emergency_plans.find_one({'circle_id': circle_id}, {'_id': 0})
    if not plan:
        raise HTTPException(status_code=404, detail="No emergency plan found for this circle")
    
    return EmergencyPlan(**plan)

@api_router.put("/emergency-plans/{plan_id}", response_model=EmergencyPlan)
async def update_emergency_plan(plan_id: str, input: EmergencyPlanUpdate, current_user: dict = Depends(get_current_user)):
    plan = await db.emergency_plans.find_one({'id': plan_id}, {'_id': 0})
    if not plan:
        raise HTTPException(status_code=404, detail="Emergency plan not found")
    
    # Verify authorization
    member = await db.members.find_one({'circle_id': plan['circle_id'], 'user_id': current_user['id']}, {'_id': 0})
    if not member or member['ring_level'] not in ['inner', 'middle']:
        raise HTTPException(status_code=403, detail="Not authorized to update emergency plan")
    
    update_dict = {k: v for k, v in input.model_dump().items() if v is not None}
    if update_dict:
        update_dict['last_updated_by'] = current_user['id']
        update_dict['updated_at'] = datetime.now(timezone.utc).isoformat()
        await db.emergency_plans.update_one({'id': plan_id}, {'$set': update_dict})
        plan.update(update_dict)
    
    return EmergencyPlan(**plan)

@api_router.delete("/emergency-plans/{plan_id}")
async def delete_emergency_plan(plan_id: str, current_user: dict = Depends(get_current_user)):
    plan = await db.emergency_plans.find_one({'id': plan_id}, {'_id': 0})
    if not plan:
        raise HTTPException(status_code=404, detail="Emergency plan not found")
    
    # Verify authorization (inner circle only can delete)
    member = await db.members.find_one({'circle_id': plan['circle_id'], 'user_id': current_user['id']}, {'_id': 0})
    if not member or member['ring_level'] != 'inner':
        raise HTTPException(status_code=403, detail="Only inner circle can delete emergency plan")
    
    await db.emergency_plans.delete_one({'id': plan_id})
    
    return {'message': 'Emergency plan deleted successfully'}

# ========== ROOT ENDPOINT ==========

@api_router.get("/")
async def root():
    return {"message": "CircleUpSquad API - Ring Theory Based"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=[origin.strip() for origin in os.environ.get('CORS_ORIGINS', 'http://localhost:3000').split(',') if origin.strip() and origin.strip() != '*'],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
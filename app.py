import os 
import datetime
# 'render_template' zaroori hai HTML files ko serve karne ke liye
from flask import Flask, request, jsonify, render_template
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from sqlalchemy import func, and_
from openai import OpenAI # OpenRouter ke liye
from werkzeug.security import generate_password_hash, check_password_hash

# --- 1. Application Setup ---
# Flask ko batayein ki 'templates' aur 'static' folder kahan hain
# Flask ko batayein ki 'templates' aur 'static' folder kahan hain (Root directory use karein)
app = Flask(__name__, template_folder='.', static_folder='.', static_url_path='')
CORS(app)

# --- 2. Database Configuration ---
# Render automatically 'DATABASE_URL' environment variable provide karta hai
database_url = os.environ.get('DATABASE_URL')

if database_url:
    # Render (PostgreSQL) fix: Postgres URL 'postgres://' se start hota hai, SQLAlchemy ko 'postgresql://' chahiye
    if database_url.startswith("postgres://"):
        database_url = database_url.replace("postgres://", "postgresql://", 1)
    app.config['SQLALCHEMY_DATABASE_URI'] = database_url
else:
    # Local (MySQL) fallback
    app.config['SQLALCHEMY_DATABASE_URI'] = 'mysql+pymysql://root:@localhost/zenbot_db'

app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)


# --- 3. Database Models ---
class User(db.Model):
    UserID = db.Column(db.Integer, primary_key=True)
    Username = db.Column(db.String(80), unique=True, nullable=False)
    Email = db.Column(db.String(120), unique=True, nullable=False)
    PasswordHash = db.Column(db.String(256), nullable=False)
    CreatedAt = db.Column(db.DateTime, default=datetime.datetime.utcnow)
    
    # --- YEH NAYA COLUMN HAI ---
    is_admin = db.Column(db.Boolean, default=False, nullable=False)

class Moods(db.Model):
    MoodID = db.Column(db.Integer, primary_key=True)
    MoodName = db.Column(db.String(50), nullable=False)
    Emoji = db.Column(db.String(10))

class MoodLog(db.Model):
    LogID = db.Column(db.Integer, primary_key=True)
    UserID = db.Column(db.Integer, db.ForeignKey('user.UserID'), nullable=False)
    MoodID = db.Column(db.Integer, db.ForeignKey('moods.MoodID'), nullable=False)
    Notes = db.Column(db.Text, nullable=True)
    LogDate = db.Column(db.Date, nullable=False, default=datetime.date.today)

class Resources(db.Model):
    ResourceID = db.Column(db.Integer, primary_key=True)
    ResourceType = db.Column(db.String(50))
    Title = db.Column(db.String(200), nullable=False)
    Description = db.Column(db.Text)
    Link = db.Column(db.String(500), nullable=False)

class Mood_Resource_Mapping(db.Model):
    MappingID = db.Column(db.Integer, primary_key=True)
    MoodID = db.Column(db.Integer, db.ForeignKey('moods.MoodID'), nullable=False)
    ResourceID = db.Column(db.Integer, db.ForeignKey('resources.ResourceID'), nullable=False)

class User_Goals(db.Model):
    GoalID = db.Column(db.Integer, primary_key=True)
    UserID = db.Column(db.Integer, db.ForeignKey('user.UserID'), nullable=False)
    GoalDescription = db.Column(db.Text, nullable=False)
    Status = db.Column(db.String(50), default='Active')
    CreatedAt = db.Column(db.DateTime, default=datetime.datetime.utcnow)

class ChatHistory(db.Model):
    MessageID = db.Column(db.Integer, primary_key=True)
    UserID = db.Column(db.Integer, db.ForeignKey('user.UserID'), nullable=False)
    UserMessage = db.Column(db.Text)
    BotResponse = db.Column(db.Text)
    Timestamp = db.Column(db.DateTime, default=datetime.datetime.utcnow)

# --- 4. API Endpoints (Login, Register, Chat, etc.) ---

@app.route('/register', methods=['POST', 'OPTIONS'])
def register():
    if request.method == 'OPTIONS':
        return jsonify({'message': 'CORS preflight successful'}), 200
    try:
        data = request.json
        username = data.get('username')
        email = data.get('email')
        password = data.get('password')
        if not username or not email or not password:
            return jsonify({'message': 'Error: Missing data!'}), 400
            
        existing_user = User.query.filter_by(Email=email).first()
        if existing_user:
            return jsonify({'message': 'Error: Email already exists!'}), 400
        
        hashed_password = generate_password_hash(password)
        new_user = User(Username=username, Email=email, PasswordHash=hashed_password)
        db.session.add(new_user)
        db.session.commit()
        return jsonify({'message': 'User registered successfully!'}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Error: {str(e)}'}), 500

@app.route('/login', methods=['POST', 'OPTIONS'])
def login():
    if request.method == 'OPTIONS':
        return jsonify({'message': 'CORS preflight successful'}), 200
    try:
        data = request.json
        email = data.get('email')
        password = data.get('password')
        user = User.query.filter_by(Email=email).first()
        if not user or not check_password_hash(user.PasswordHash, password):
            return jsonify({'message': 'Error: Invalid email or password!'}), 401
        
        # --- YEH UPDATE HUA HAI ---
        # Ab hum 'is_admin' status bhi bhejenge
        return jsonify({
            'message': 'Login successful!',
            'userID': user.UserID,
            'username': user.Username,
            'is_admin': user.is_admin # <-- Naya data
        }), 200
    except Exception as e:
        return jsonify({'message': f'Error: {str(e)}'}), 500

@app.route('/chat', methods=['POST', 'OPTIONS'])
def chat():
    if request.method == 'OPTIONS':
        return jsonify({'message': 'CORS preflight successful'}), 200

    print("\n--- NEW CHAT REQUEST (OpenRouter) ---")
    
    try:
        API_KEY = os.getenv("OPENROUTER_API_KEY")
        if not API_KEY:
            print("!!! ERROR: OPENROUTER_API_KEY environment variable is NOT SET!")
            raise Exception("API Key not set")
        else:
            print(f"OpenRouter Key Found: ...{API_KEY[-4:]}")

        client = OpenAI(base_url="https://openrouter.ai/api/v1", api_key=API_KEY)
        data = request.json
        user_message = data['message']
        print(f"User Message Received: {user_message}")
        system_prompt = (
            "You are ZenBot, a kind, empathetic, and supportive mental health assistant. "
            "You are NOT a doctor or therapist and you MUST NOT give medical advice. "
            "Your role is to provide a safe space for users to express feelings, offer "
            "positive reinforcement, and suggest simple, non-medical mindfulness or relaxation techniques "
            "(like deep breathing, journaling, or listening to music). "
            "Keep your responses concise, warm, and supportive (2-3 sentences max)."
        )
        completion = client.chat.completions.create(
            extra_headers={"HTTP-Referer": "http://localhost:5000", "X-Title": "ZenBot"},
            model="openai/gpt-oss-20b:free",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_message}
            ]
        )
        bot_response = completion.choices[0].message.content
        return jsonify({'response': bot_response})
    except Exception as e:
        print(f"\n!!!!!!!!! OPENROUTER API ERROR !!!!!!!!!")
        print(f"Error Details: {e}")
        print("!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!\n")
        return jsonify({'response': 'Sorry, I am having trouble connecting to my brain right now. Please try again later.'}), 500

@app.route('/log-mood', methods=['POST', 'OPTIONS'])
def log_mood():
    if request.method == 'OPTIONS':
        return jsonify({'message': 'CORS preflight successful'}), 200
    try:
        data = request.json
        userID = data.get('userID')
        moodName = data.get('moodName')
        if not userID:
            return jsonify({'message': 'Error: User ID is required!'}), 400
        mood = Moods.query.filter_by(MoodName=moodName).first()
        if not mood:
            return jsonify({'message': 'Error: Invalid mood name!'}), 400
        new_log = MoodLog(UserID=userID, MoodID=mood.MoodID, LogDate=datetime.date.today())
        db.session.add(new_log)
        db.session.commit()
        return jsonify({'message': f'Mood "{moodName}" logged successfully!'}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Error: {str(e)}'}), 500

@app.route('/save-chat', methods=['POST', 'OPTIONS'])
def save_chat():
    if request.method == 'OPTIONS':
        return jsonify({'message': 'CORS preflight successful'}), 200
    try:
        data = request.json
        userID = data.get('userID')
        userMessage = data.get('userMessage')
        botResponse = data.get('botResponse')
        if not userID:
            return jsonify({'message': 'Error: User ID is required!'}), 400
        new_chat = ChatHistory(UserID=userID, UserMessage=userMessage, BotResponse=botResponse)
        db.session.add(new_chat)
        db.session.commit()
        return jsonify({'message': 'Chat saved successfully!'}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Error: {str(e)}'}), 500

@app.route('/get-mood-chart-data', methods=['GET'])
def get_mood_chart_data():
    try:
        userID = request.args.get('userID')
        if not userID:
            return jsonify({'message': 'Error: User ID is required!'}), 400
        today = datetime.date.today()
        seven_days_ago = today - datetime.timedelta(days=6)
        mood_data = db.session.query(
            Moods.MoodName, 
            func.count(MoodLog.LogID).label('count')
        ).join(
            Moods, MoodLog.MoodID == Moods.MoodID
        ).filter(
            MoodLog.UserID == userID,
            MoodLog.LogDate >= seven_days_ago,
            MoodLog.LogDate <= today
        ).group_by(
            Moods.MoodName
        ).all()
        labels = [data.MoodName for data in mood_data]
        data_points = [data.count for data in mood_data]
        return jsonify({'labels': labels, 'data': data_points}), 200
    except Exception as e:
        return jsonify({'message': f'Error: {str(e)}'}), 500

@app.route('/get-resources', methods=['GET'])
def get_resources():
    try:
        resources = Resources.query.all()
        resources_list = []
        for res in resources:
            resources_list.append({'id': res.ResourceID, 'type': res.ResourceType, 'title': res.Title, 'description': res.Description, 'link': res.Link})
        return jsonify(resources_list), 200
    except Exception as e:
        return jsonify({'message': f'Error: {str(e)}'}), 500

@app.route('/get-goals', methods=['GET'])
def get_goals():
    try:
        userID = request.args.get('userID')
        if not userID:
            return jsonify({'message': 'Error: User ID is required!'}), 400
        goals = User_Goals.query.filter_by(UserID=userID, Status='Active').all()
        goals_list = []
        for goal in goals:
            goals_list.append({'id': goal.GoalID, 'description': goal.GoalDescription, 'status': goal.Status})
        return jsonify(goals_list), 200
    except Exception as e:
        return jsonify({'message': f'Error: {str(e)}'}), 500

@app.route('/add-goal', methods=['POST', 'OPTIONS'])
def add_goal():
    if request.method == 'OPTIONS':
        return jsonify({'message': 'CORS preflight successful'}), 200
    try:
        data = request.json
        userID = data.get('userID')
        description = data.get('description')
        if not userID or not description:
            return jsonify({'message': 'Error: User ID and description are required!'}), 400
        new_goal = User_Goals(UserID=userID, GoalDescription=description, Status='Active')
        db.session.add(new_goal)
        db.session.commit()
        return jsonify({'id': new_goal.GoalID, 'description': new_goal.GoalDescription, 'status': new_goal.Status}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Error: {str(e)}'}), 500

@app.route('/delete-goal/<int:goalID>', methods=['DELETE', 'OPTIONS'])
def delete_goal(goalID):
    if request.method == 'OPTIONS':
        return jsonify({'message': 'CORS preflight successful'}), 200
    try:
        goal = User_Goals.query.get(goalID)
        if not goal:
            return jsonify({'message': 'Error: Goal not found!'}), 404
        db.session.delete(goal)
        db.session.commit()
        return jsonify({'message': 'Goal deleted successfully!'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Error: {str(e)}'}), 500

@app.route('/get-mood-history', methods=['GET'])
def get_mood_history():
    try:
        userID = request.args.get('userID')
        if not userID:
            return jsonify({'message': 'Error: User ID is required!'}), 400
        history = db.session.query(
            MoodLog.LogDate,
            Moods.MoodName,
            Moods.Emoji,
            MoodLog.Notes
        ).join(
            Moods, MoodLog.MoodID == Moods.MoodID
        ).filter(
            MoodLog.UserID == userID
        ).order_by(
            MoodLog.LogDate.desc()
        ).all()
        history_list = []
        for log in history:
            history_list.append({'date': log.LogDate.strftime('%Y-%m-%d'), 'mood': log.MoodName, 'emoji': log.Emoji, 'notes': log.Notes})
        return jsonify(history_list), 200
    except Exception as e:
        return jsonify({'message': f'Error: {str(e)}'}), 500

@app.route('/change-password', methods=['POST', 'OPTIONS'])
def change_password():
    if request.method == 'OPTIONS':
        return jsonify({'message': 'CORS preflight successful'}), 200
    try:
        data = request.json
        userID = data.get('userID')
        old_password = data.get('oldPassword')
        new_password = data.get('newPassword')
        if not userID or not old_password or not new_password:
            return jsonify({'message': 'Error: All fields are required!'}), 400
        user = User.query.get(userID)
        if not user:
            return jsonify({'message': 'Error: User not found!'}), 404
        if not check_password_hash(user.PasswordHash, old_password):
            return jsonify({'message': 'Error: Incorrect old password!'}), 401
        new_hashed_password = generate_password_hash(new_password)
        user.PasswordHash = new_hashed_password
        db.session.commit()
        return jsonify({'message': 'Password updated successfully!'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Error: {str(e)}'}), 500


# --- 5. NAYE ADMIN ROUTES ---
# Yeh routes/APIs admin panel ke liye data bhejenge

@app.route('/admin/stats', methods=['GET'])
def admin_stats():
    # Yahan check kar sakte hain ki user admin hai ya nahi
    # (Abhi ke liye, hum assume kar rahe hain ki admin.js call kar raha hai)
    
    try:
        total_users = User.query.count()
        total_logs = MoodLog.query.count()
        
        # Site ka dominant mood
        dominant_mood_query = db.session.query(
            Moods.MoodName, 
            func.count(MoodLog.LogID).label('mood_count')
        ).join(Moods, MoodLog.MoodID == Moods.MoodID) \
         .group_by(Moods.MoodName) \
         .order_by(func.count(MoodLog.LogID).desc()) \
         .first()
         
        dominant_mood = dominant_mood_query.MoodName if dominant_mood_query else 'N/A'

        # Admin chart ke liye data
        chart_data_query = db.session.query(
            Moods.MoodName, 
            func.count(MoodLog.LogID).label('count')
        ).join(Moods, MoodLog.MoodID == Moods.MoodID) \
         .group_by(Moods.MoodName).all()
         
        chart_labels = [data.MoodName for data in chart_data_query]
        chart_data = [data.count for data in chart_data_query]

        return jsonify({
            'total_users': total_users,
            'total_logs': total_logs,
            'dominant_mood': dominant_mood,
            'chart_data': {
                'labels': chart_labels,
                'data': chart_data
            }
        }), 200
        
    except Exception as e:
        return jsonify({'message': f'Error: {str(e)}'}), 500

@app.route('/admin/all-moods', methods=['GET'])
def admin_all_moods():
    try:
        # Saare logs, user aur mood ke naam ke saath
        all_logs = db.session.query(
            User.Username,
            Moods.MoodName,
            Moods.Emoji,
            MoodLog.LogDate
        ).join(User, MoodLog.UserID == User.UserID) \
         .join(Moods, MoodLog.MoodID == Moods.MoodID) \
         .order_by(MoodLog.LogDate.desc()) \
         .limit(100) # Limit to 100 recent logs
         
        logs_list = []
        for log in all_logs:
            logs_list.append({
                'username': log.Username,
                'mood': log.MoodName,
                'emoji': log.Emoji,
                'date': log.LogDate.strftime('%Y-%m-%d')
            })
            
        return jsonify(logs_list), 200
        
    except Exception as e:
        return jsonify({'message': f'Error: {str(e)}'}), 500

# --- 6. NAYE HTML PAGE SERVING ROUTES ---
# Yeh routes user ko 'templates' folder se HTML pages dikhayenge

@app.route('/')
def home_page():
    return render_template('index.html')

@app.route('/login_page')
def login_page():
    return render_template('login.html')

@app.route('/register_page')
def register_page():
    return render_template('register.html')

@app.route('/dashboard_page')
def dashboard_page():
    return render_template('dashboard.html')

@app.route('/resources_page')
def resources_page():
    return render_template('resources.html')

@app.route('/goals_page')
def goals_page():
    return render_template('goals.html')

@app.route('/history_page')
def history_page():
    return render_template('mood-history.html')

@app.route('/settings_page')
def settings_page():
    return render_template('settings.html')

# --- YEH NAYA ADMIN PAGE ROUTE HAI ---
@app.route('/admin_page')
def admin_page():
    # Yahan bhi security check daal sakte hain
    return render_template('admin.html')

# --- 7. Run the Application ---
if __name__ == '__main__':
    with app.app_context():
        db.create_all()
        
        # (Saara default data populate karne waala code waisa hi hai)
        if not Moods.query.first():
            print("Populating default moods...")
            default_moods = [
                Moods(MoodName='Happy', Emoji='😊'),
                Moods(MoodName='Sad', Emoji='😢'),
                Moods(MoodName='Stressed', Emoji='😫'),
                Moods(MoodName='Anxious', Emoji='😟'),
                Moods(MoodName='Neutral', Emoji='😐')
            ]
            db.session.bulk_save_objects(default_moods)
            db.session.commit()
            
        if not Resources.query.first():
            print("Populating default resources...")
            default_resources = [
                Resources(ResourceType='Article', Title='5 Simple Breathing Exercises', Description='Calm your mind in minutes.', Link='#'),
                Resources(ResourceType='Video', Title='10-Min Guided Meditation', Description='A guided session for beginners.', Link='#'),
                Resources(ResourceType='Article', Title='Understanding Anxiety', Description='Learn about the causes and types.', Link='#'),
                Resources(ResourceType='Article', Title='The Benefits of Journaling', Description='How writing can improve your mood.', Link='#'),
                Resources(ResourceType='Video', Title='Uplifting Music Playlist', Description='A playlist to boost your spirits.', Link='#')
            ]
            db.session.bulk_save_objects(default_resources)
            db.session.commit()

        if not Mood_Resource_Mapping.query.first():
            print("Populating default mappings...")
            default_mappings = [
                Mood_Resource_Mapping(MoodID=3, ResourceID=1),
                Mood_Resource_Mapping(MoodID=4, ResourceID=1),
                Mood_Resource_Mapping(MoodID=4, ResourceID=2),
                Mood_Resource_Mapping(MoodID=2, ResourceID=4),
                Mood_Resource_Mapping(MoodID=2, ResourceID=5)
            ]
            db.session.bulk_save_objects(default_mappings)
            db.session.commit()


    app.run(debug=True)

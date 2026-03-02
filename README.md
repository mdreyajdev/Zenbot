🧠 ZenBot: AI-Powered Mental Health Companion

ZenBot is a comprehensive, AI-powered web application designed to support mental well-being. It provides a safe, private, and accessible space for users to track their moods, interact with an empathetic AI chatbot, manage personal goals, and access curated mental health resources.

🚀 Features

🌟 For Users

🤖 AI Chatbot: Chat with an intelligent, empathetic AI (powered by OpenRouter/Gemma-7b) that offers support and conversation in real-time.

😊 Mood Tracking: Log your daily mood with a single click and visualize your emotional trends over the last 7 days via dynamic charts.

📝 Goal Setting: Set, track, and manage personal wellness goals (CRUD functionality).

📚 Resources: Access a curated library of helpful articles and videos for mental health.

🔒 Secure & Private: Robust user authentication (Login/Register) with password hashing to ensure data privacy.

📜 History: View a complete history of all past mood logs and journal entries.

👑 For Admins

Admin Panel: A dedicated dashboard to view system-wide analytics.

Stats: Monitor total users, total mood logs, and the site's "Dominant Mood".

User Insights: View a master list of recent mood logs from all users.

🛠️ Tech Stack

Frontend: HTML5, CSS3, JavaScript, Chart.js

Backend: Python, Flask

Database: MySQL (via XAMPP/phpMyAdmin) & SQLAlchemy ORM

AI Integration: OpenRouter API (Google Gemma Model)

Authentication: Werkzeug Security (Password Hashing)

📸 Screenshots

Homepage

User Dashboard





AI Chatbot

Admin Panel





⚙️ Installation & Setup

Follow these steps to run ZenBot locally on your machine.

Prerequisites

Python 3.10+ installed.

XAMPP (or any MySQL server) installed and running.

Git (optional, for cloning).

1. Clone the Repository

git clone [https://github.com/your-username/ZenBot.git](https://github.com/your-username/ZenBot.git)
cd ZenBot


2. Set Up Virtual Environment

# Create virtual environment
python -m venv venv

# Activate (Windows)
venv\Scripts\activate

# Activate (Mac/Linux)
source venv/bin/activate


3. Install Dependencies

pip install -r requirements.txt


(Note: If requirements.txt is missing, install manually: pip install Flask Flask-SQLAlchemy Flask-Cors pymysql openai werkzeug)

4. Configure Database

Open XAMPP Control Panel and start Apache and MySQL.

Go to http://localhost/phpmyadmin.

Create a new database named zenbot_db.

Open app.py and ensure the database URI matches your config:

app.config['SQLALCHEMY_DATABASE_URI'] = 'mysql+pymysql://root:@localhost/zenbot_db'


5. Set Up API Key

You need an API key from OpenRouter.

# Windows (CMD)
set OPENROUTER_API_KEY=your_key_here

# Mac/Linux
export OPENROUTER_API_KEY=your_key_here


6. Run the Application

python app.py


Visit http://127.0.0.1:5000/ in your browser.

📂 Project Structure

ZenBot/
├── static/             # CSS, JS, Images
│   ├── style.css
│   ├── app.js
│   ├── auth.js
│   ├── admin.js
│   └── ...
├── templates/          # HTML Files
│   ├── index.html
│   ├── dashboard.html
│   ├── login.html
│   └── ...
├── venv/               # Virtual Environment
├── app.py              # Main Flask Application
├── README.md           # Project Documentation
└── requirements.txt    # Python Dependencies


🤝 Contributing

Contributions are welcome!

Fork the repository.

Create a new feature branch (git checkout -b feature/AmazingFeature).

Commit your changes (git commit -m 'Add some AmazingFeature').

Push to the branch (git push origin feature/AmazingFeature).

Open a Pull Request.

📄 License

This project is licensed under the MIT License.

Made with ❤️ by [Your Name]

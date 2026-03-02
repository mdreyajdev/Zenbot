// Yeh code tab chalega jab poora page load ho jayega
async function logMoodToBackendAndChat(moodName, silent = false) {

    // UserID ko localStorage se nikaalein
    const userID = localStorage.getItem('userID');
    if (!userID) {
        if (!silent) {
            alert('You must be logged in to log your mood.');
        } else {
            console.log("Skipping mood log: User not logged in.");
        }
        return;
    }

    // Backend ko data bhejein
    try {
        const response = await fetch('http://127.0.0.1:5000/log-mood', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                userID: userID,
                moodName: moodName
            })
        });

        const result = await response.json();

        // Chat window ko select karo (yeh app.js mein 'chatWindow' se alag hai)
        const localChatWindow = document.querySelector('.chat-window');

        if (response.ok) {
            // Chat window mein confirmation message dikhayein
            const confirmationMessage = `Thanks! You've logged your mood as: ${moodName}`;

            // Naya message div banao
            const messageDiv = document.createElement('div');
            messageDiv.classList.add('chat-message', 'bot');
            messageDiv.textContent = confirmationMessage;
            localChatWindow.appendChild(messageDiv);
            localChatWindow.scrollTop = localChatWindow.scrollHeight;

        } else {
            if (!silent) alert(result.message); // Error message dikhayein
        }

    } catch (error) {
        console.error('Mood log error:', error);
        if (!silent) alert('Could not log mood. Please try again.');
    }
}

let lastLoggedFaceMood = null;
let lastLogTime = 0;

function logMoodFromFace(mappedMood, dominantMood) {
    const now = Date.now();

    // Har 5 second mein sirf ek baar log karo, taaki server spam na ho
    if (mappedMood !== lastLoggedFaceMood || (now - lastLogTime > 5000)) {

        // Pehle, saare emoji buttons ko un-select karo
        const moodButtons = document.querySelectorAll('.mood-btn');
        moodButtons.forEach(btn => btn.classList.remove('selected'));

        // Ab, detect kiye gaye mood waale button ko highlight karo
        const matchingButton = document.querySelector(`.mood-btn[data-mood="${mappedMood}"]`);
        if (matchingButton) {
            matchingButton.classList.add('selected');
        }

        // Ab backend ko call karo
        logMoodToBackendAndChat(mappedMood, true);

        // Aakhiri log time update karo
        lastLoggedFaceMood = mappedMood;
        lastLogTime = now;
    }
}

document.addEventListener('DOMContentLoaded', () => {


    const username = localStorage.getItem('username'); // Login se save kiya hua naam
    const welcomeMessage = document.getElementById('welcome-message');

    if (username) {
        welcomeMessage.textContent = `Welcome back, ${username}!`;
    } else {
        welcomeMessage.textContent = 'Welcome back!'; // Agar user directly page khole
    }

    // --- 1. Saare Zaroori HTML Elements ko Select Karein ---

    // Chatbot ke elements
    const chatWindow = document.querySelector('.chat-window');
    const chatInput = document.getElementById('chat-input');
    const sendButton = document.getElementById('send-btn');

    // Mood ke elements
    const moodButtons = document.querySelectorAll('.mood-btn');

    // Chart ka element
    const ctx = document.getElementById('moodChart').getContext('2d');


    // --- 2. Helper Functions (Inko pehle define karna zaroori hai) ---

    /**
     * Function: Message ko chat window mein add karne ke liye
     * @param {string} message - Message jo dikhana hai
     * @param {string} type - 'user' ya 'bot'
     */
    function appendMessage(message, type) {
        // Ek naya 'div' element banayein
        const messageDiv = document.createElement('div');

        // Usko CSS class dein
        messageDiv.classList.add('chat-message', type); // type 'user' ya 'bot' hoga

        // Uske andar message text daalein
        messageDiv.textContent = message;

        // Usko chat window mein add karein
        chatWindow.appendChild(messageDiv);

        // Naya message aate hi scroll karke neeche aa jao
        chatWindow.scrollTop = chatWindow.scrollHeight;
    }
    /**
         * Function: Chat ko Database mein Save karne ke liye
         */
    async function saveChatToDB(userID, userMessage, botResponse) {
        try {
            const response = await fetch('http://127.0.0.1:5000/save-chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    userID: userID,
                    userMessage: userMessage,
                    botResponse: botResponse
                })
            });

            if (!response.ok) {
                // Agar save nahi bhi hua, toh user ko pareshan mat karo
                // Bas console mein error dikha do
                console.error('Failed to save chat history.');
            }

        } catch (error) {
            console.error('Error saving chat:', error);
        }
    }

    /**
     * Function: Bot ka reply decide karne ke liye
     * @param {string} userMessage - User ka input
     */
    function getBotResponse(userMessage) {
        const msg = userMessage.toLowerCase(); // Message ko lowercase mein convert karein

        if (msg.includes('stressed') || msg.includes('anxious') || msg.includes('pareshan')) {
            return "It's okay to feel stressed. Try taking 5 deep breaths. Inhale for 4 seconds, and exhale for 6. You can do this.";
        }
        else if (msg.includes('sad') || msg.includes('low') || msg.includes('udaas')) {
            return "I'm sorry to hear that. Remember to be kind to yourself. Listening to your favorite uplifting music can often help.";
        }
        else if (msg.includes('happy') || msg.includes('khush') || msg.includes('great')) {
            return "That's wonderful to hear! Hold on to that feeling. What's one small thing you can do to celebrate it?";
        }
        else if (msg.includes('hello') || msg.includes('hi') || msg.includes('hey')) {
            return "Hello! How are you feeling today?";
        }
        else {
            return "Thanks for sharing. If you're looking for support, you can tell me if you feel 'stressed', 'sad', or 'happy'.";
        }
    }

    /**
     * Function: Message bhejne ke liye (Chatbot) - AB YEH GEMINI SE BAAT KAREGA
     */
    async function sendMessage() {
        const userMessage = chatInput.value.trim(); // User ka message

        if (userMessage === "") return; // Agar input khali hai, toh kuch mat karo

        // 1. User ka message screen par dikhao
        appendMessage(userMessage, 'user');
        chatInput.value = ""; // Input field khali karo

        // 2. "Bot is typing..." message dikhao
        const typingMessage = document.createElement('div');
        typingMessage.classList.add('chat-message', 'bot', 'typing');
        typingMessage.textContent = 'ZenBot is typing...';
        chatWindow.appendChild(typingMessage);
        chatWindow.scrollTop = chatWindow.scrollHeight; // Scroll neeche karo

        // 3. Backend API (@app.route('/chat')) ko call karo
        try {
            const response = await fetch('http://127.0.0.1:5000/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: userMessage })
            });

            const data = await response.json();
            const botResponse = data.response;

            // 4. "typing..." message hatao
            chatWindow.removeChild(typingMessage);

            // 5. Asli response (Gemini se aaya) dikhao
            appendMessage(botResponse, 'bot');

            // 6. Chat ko DB mein save karo
            const userID = localStorage.getItem('userID');
            if (userID) {
                saveChatToDB(userID, userMessage, botResponse);
            }

        } catch (error) {
            console.error('Chat API error:', error);
            // "typing..." message hatao
            chatWindow.removeChild(typingMessage);
            // Error dikhao
            appendMessage('Sorry, I couldn\'t connect. Please try again.', 'bot');
        }
    }


    // --- 3. Event Listeners (User Actions) ---

    // Chatbot: 'Send' button par click
    sendButton.addEventListener('click', sendMessage);

    // Chatbot: 'Enter' key dabane par
    chatInput.addEventListener('keypress', function (event) {
        if (event.key === 'Enter') {
            sendMessage();
        }
    });

    // Mood Logger: Emoji buttons par click
    moodButtons.forEach(button => {
        button.addEventListener('click', async () => { // <--- 'async' add karein

            // 1. Sabhi buttons se 'selected' class hata dein
            moodButtons.forEach(btn => btn.classList.remove('selected'));

            // 2. Sirf usi button par 'selected' class add karein jo click hua hai
            button.classList.add('selected');

            // 3. Button ka mood data-attribute se nikaalein
            const moodName = button.dataset.mood;

            // 4. UserID ko localStorage se nikaalein
            const userID = localStorage.getItem('userID');

            if (!userID) {
                alert('You must be logged in to log your mood.');
                return;
            }

            // 5. Backend ko data bhejein
            try {
                const response = await fetch('http://127.0.0.1:5000/log-mood', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        userID: userID,
                        moodName: moodName
                    })
                });

                const result = await response.json();

                if (response.ok) {
                    // 6. Chat window mein confirmation message dikhayein
                    const confirmationMessage = `Thanks! You've logged your mood as: ${moodName}`;
                    appendMessage(confirmationMessage, 'bot');
                } else {
                    alert(result.message); // Error message dikhayein
                }

            } catch (error) {
                console.error('Mood log error:', error);
                alert('Could not log mood. Please try again.');
            }
        });
    });

    /**
         * Function: Chart ke liye real data fetch karna
         */
    async function fetchChartData() {
        const userID = localStorage.getItem('userID');
        if (!userID) {
            console.error("No user ID found for chart.");
            return null; // Data nahi mila
        }

        try {
            // Backend API ko call karein
            const response = await fetch(`http://127.0.0.1:5000/get-mood-chart-data?userID=${userID}`);

            if (!response.ok) {
                console.error("Failed to fetch chart data.");
                return null;
            }

            const data = await response.json();
            return data; // { labels: ['Happy', 'Sad'], data: [3, 1] }

        } catch (error) {
            console.error("Error fetching chart data:", error);
            return null;
        }
    }


    // --- 4. Initialization (Page Load par kya ho) ---

    // Chart ko 'async' function mein load karein taaki data fetch kar sakein
    async function loadDashboardChart() {
        // 1. Backend se data fetch karein
        let chartData = await fetchChartData();

        // Dominant mood card ke element ko select karo
        const dominantMoodElement = document.getElementById('dominant-mood-text');

        // 2. Agar data nahi mila, toh default (dummy) data dikhayein
        if (!chartData || chartData.labels.length === 0) {
            chartData = {
                labels: ['No Data Yet'],
                data: [1]
            };
            // Card ko bhi update karo
            dominantMoodElement.innerHTML = "N/A";

        } else {
            // --- YEH NAYA LOGIC HAI (Dominant Mood Calculate karna) ---

            // 1. Emoji map banao
            const moodEmojis = {
                'Happy': '😊',
                'Sad': '😢',
                'Stressed': '😫',
                'Anxious': '😟',
                'Neutral': '😐'
            };

            // 2. Data mein se sabse bada number (max count) dhoondo
            const maxCount = Math.max(...chartData.data);

            // 3. Us number ka index (position) dhoondo
            const maxIndex = chartData.data.indexOf(maxCount);

            // 4. Us index se mood ka naam (label) nikaalo
            const dominantMoodName = chartData.labels[maxIndex];

            // 5. Mood ke naam se emoji nikaalo
            const dominantEmoji = moodEmojis[dominantMoodName] || '🧠'; // Fallback emoji

            // 6. Card ke text ko update kar do
            dominantMoodElement.innerHTML = `${dominantMoodName} ${dominantEmoji}`;

            // --- NAYA LOGIC YAHAN KHATM ---
        }

        // 3. Ab Chart banayein (Yeh code pehle jaisa hi hai)
        const ctx = document.getElementById('moodChart').getContext('2d');
        const moodChart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: chartData.labels, // Backend se aaye labels
                datasets: [{
                    label: 'Your Moods (Last 7 Days)',
                    data: chartData.data, // Backend se aaya data
                    backgroundColor: [
                        '#2ecc71', // Happy (Green)
                        '#3498db', // Sad (Blue)
                        '#e74c3c', // Stressed (Red)
                        '#f39c12', // Anxious (Orange)
                        '#95a5a6', // Neutral (Grey)
                        // Aap aur colors add kar sakte hain
                    ],
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'top',
                    }
                }
            }
        });
    }

    // Page load hote hi chart ko load karein
    loadDashboardChart();

    // 5. Admin Link Logic (NEW)
    // -----------------------------
    (function addAdminLink() {
        const isAdmin = localStorage.getItem('is_admin');
        if (isAdmin === 'true') {
            const sidebar = document.querySelector('.sidebar ul');
            if (sidebar) {
                // Check if link already exists
                const existing = document.querySelector('.sidebar a.admin-link');
                if (!existing) {
                    const li = document.createElement('li');
                    const a = document.createElement('a');
                    a.href = '/admin.html';
                    a.classList.add('admin-link');
                    a.innerHTML = '👑 Admin Panel';
                    li.appendChild(a);
                    sidebar.appendChild(li);
                }
            }
        }
    })();

    // --- Logout Logic ---
    const logoutBtn = document.getElementById('logout-btn');

    if (logoutBtn) {
        logoutBtn.addEventListener('click', (event) => {
            // 1. Link ko default click hone se rokein
            event.preventDefault();

            // 2. Local storage se user data clear karein
            localStorage.removeItem('userID');
            localStorage.removeItem('username');

            // 3. Login page par bhej dein
            alert('You have been logged out.');
            window.location.href = 'login.html';
        });
    }

}); // <-- Yeh 'DOMContentLoaded' ka closing bracket hai
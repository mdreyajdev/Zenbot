// Yeh code tab chalega jab poora page load ho jayega
document.addEventListener('DOMContentLoaded', () => {

    // --- 1. Admin Security Check ---
    const isAdmin = localStorage.getItem('is_admin') === 'true';
    if (!isAdmin) {
        // Agar user admin nahi hai, toh usey yahan nahi hona chahiye!
        alert('You do not have permission to access this page.');
        window.location.href = 'dashboard.html'; // Waapas dashboard par bhejo
        return; // Function ko yahin rok do
    }

    // --- 2. Zaroori Elements ko Select Karein ---
    const totalUsersEl = document.getElementById('total-users');
    const totalLogsEl = document.getElementById('total-logs');
    const dominantMoodEl = document.getElementById('dominant-mood');
    const tableBody = document.getElementById('mood-logs-table-body');
    const adminChartCtx = document.getElementById('adminMoodChart')?.getContext('2d');
    const sidebarMenu = document.getElementById('sidebar-menu-list');

    // --- 3. Sidebar mein "Admin Panel" ko 'active' dikhao ---
    // (Aapke app.js waale code ko yahan bhi daal rahe hain)
    if (sidebarMenu) {
        // Pehle se 'active' class (agar kahin hai) toh hatao
        const currentActive = sidebarMenu.querySelector('.active');
        if (currentActive) {
            currentActive.classList.remove('active');
        }
        
        // Admin link add karo aur use 'active' banao
        const adminLink = document.createElement('li');
        adminLink.classList.add('active'); // <-- Ise 'active' banaya
        adminLink.innerHTML = `<a href="admin.html" style="color: #e74c3c; font-weight: 600;">Admin Panel</a>`;
        sidebarMenu.appendChild(adminLink);
    }
    
    // --- 4. Logout Button Logic ---
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (event) => {
            event.preventDefault(); 
            localStorage.removeItem('userID');
            localStorage.removeItem('username');
            localStorage.removeItem('is_admin'); // Admin status bhi clear karo
            alert('You have been logged out.');
            window.location.href = 'login.html';
        });
    }

    // --- 5. Data Load Karne Waale Functions ---

    /**
     * Function: Stat cards (Total Users, etc.) aur Pie Chart ko load karna
     */
    async function loadAdminStats() {
        try {
            const response = await fetch('http://127.0.0.1:5000/admin/stats');
            if (!response.ok) {
                console.error("Failed to fetch admin stats.");
                return;
            }
            
            const stats = await response.json();

            // Stat cards ko update karo
            totalUsersEl.textContent = stats.total_users;
            totalLogsEl.textContent = stats.total_logs;
            dominantMoodEl.textContent = stats.dominant_mood;

            // Pie chart ko update karo
            if (adminChartCtx && stats.chart_data) {
                buildAdminChart(stats.chart_data.labels, stats.chart_data.data);
            }

        } catch (error) {
            console.error("Error fetching admin stats:", error);
        }
    }

    /**
     * Function: Saare users ki mood history table load karna
     */
    async function loadAllMoodLogs() {
        try {
            const response = await fetch('http://127.0.0.1:5000/admin/all-moods');
            if (!response.ok) {
                tableBody.innerHTML = '<tr><td colspan="3" style="text-align: center; color: red;">Failed to load data.</td></tr>';
                return;
            }

            const logs = await response.json();
            
            if (logs.length === 0) {
                tableBody.innerHTML = '<tr><td colspan="3" style="text-align: center;">No mood logs found yet.</td></tr>';
                return;
            }

            // "Loading..." waali row hatao
            tableBody.innerHTML = ''; 

            // Har log ke liye nayi row banao
            logs.forEach(log => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${log.username}</td>
                    <td>${log.emoji} ${log.mood}</td>
                    <td>${log.date}</td>
                `;
                tableBody.appendChild(row);
            });

        } catch (error) {
            console.error("Error fetching all mood logs:", error);
            tableBody.innerHTML = '<tr><td colspan="3" style="text-align: center; color: red;">Error loading data.</td></tr>';
        }
    }

    /**
     * Function: Pie Chart Banana
     */
    function buildAdminChart(labels, data) {
        if (window.myAdminChart) {
            window.myAdminChart.destroy();
        }
        window.myAdminChart = new Chart(adminChartCtx, {
            type: 'pie',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Site Mood Distribution',
                    data: data,
                    backgroundColor: [
                        '#2ecc71', '#3498db', '#e74c3c', '#f39c12', '#95a5a6',
                        '#1abc9c', '#9b59b6' // Extra colors
                    ],
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { position: 'top' } }
            }
        });
    }

    // --- 6. Page Load hote hi Data Fetch Karo ---
    loadAdminStats();
    loadAllMoodLogs();

});
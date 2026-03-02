document.addEventListener('DOMContentLoaded', () => {

    const resourceGrid = document.getElementById('resource-grid');

    // Function to fetch resources from backend
    async function loadResources() {
        try {
            const response = await fetch('http://127.0.0.1:5000/get-resources');
            if (!response.ok) {
                resourceGrid.innerHTML = '<div class="resource-card-placeholder">Failed to load resources.</div>';
                return;
            }

            const resources = await response.json();

            // "Loading..." message hatao
            resourceGrid.innerHTML = ''; 

            if (resources.length === 0) {
                resourceGrid.innerHTML = '<div class="resource-card-placeholder">No resources found.</div>';
                return;
            }

            // Har resource ke liye ek card banao
            resources.forEach(res => {
                const card = document.createElement('div');
                card.className = 'resource-card'; // Iske liye CSS add karna hoga
                
                // Card ka icon (Article ya Video)
                const icon = (res.type === 'Video') ? '🎥' : '📄';

                card.innerHTML = `
                    <div class="resource-icon">${icon}</div>
                    <div class="resource-content">
                        <h4>${res.title}</h4>
                        <p>${res.description}</p>
                        <a href="${res.link}" target="_blank">View Resource</a>
                    </div>
                `;
                resourceGrid.appendChild(card);
            });

        } catch (error) {
            console.error('Error fetching resources:', error);
            resourceGrid.innerHTML = '<div class="resource-card-placeholder">Error loading resources.</div>';
        }
    }
	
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

    // Page load hote hi resources fetch karo
    loadResources();
});resources.js
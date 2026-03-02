document.addEventListener('DOMContentLoaded', () => {

    const goalsListContainer = document.getElementById('goals-list-container');
    const goalInput = document.getElementById('goal-input');
    const addGoalBtn = document.getElementById('add-goal-btn');
    const userID = localStorage.getItem('userID');

    // Function: Backend se saare goals fetch karna
    async function loadGoals() {
        if (!userID) {
            goalsListContainer.innerHTML = '<div class="goal-item-placeholder">Please login to see goals.</div>';
            return;
        }

        try {
            const response = await fetch(`http://127.0.0.1:5000/get-goals?userID=${userID}`);
            if (!response.ok) {
                goalsListContainer.innerHTML = '<div class="goal-item-placeholder">Failed to load goals.</div>';
                return;
            }

            const goals = await response.json();
            displayGoals(goals);

        } catch (error) {
            console.error('Error loading goals:', error);
            goalsListContainer.innerHTML = '<div class="goal-item-placeholder">Error loading goals.</div>';
        }
    }

    // Function: Goals ko HTML mein render karna
    function displayGoals(goals) {
        goalsListContainer.innerHTML = ''; // List ko khali karo

        if (goals.length === 0) {
            goalsListContainer.innerHTML = '<div class="goal-item-placeholder">You have no active goals. Add one!</div>';
            return;
        }

        goals.forEach(goal => {
            appendGoalToUI(goal);
        });
    }

    // Function: Ek naye goal ko UI mein add karna
    function appendGoalToUI(goal) {
        const goalElement = document.createElement('div');
        goalElement.className = 'goal-item';
        goalElement.dataset.id = goal.id; // Goal ID ko element par store karo
        
        goalElement.innerHTML = `
            <p>${goal.description}</p>
            <button class="delete-goal-btn">Delete</button>
        `;
        goalsListContainer.appendChild(goalElement);
    }

    // Event Listener: "Add Goal" button par click
    addGoalBtn.addEventListener('click', async () => {
        const description = goalInput.value.trim();
        if (description === "") {
            alert('Please enter a goal.');
            return;
        }

        try {
            const response = await fetch('http://127.0.0.1:5000/add-goal', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userID: userID,
                    description: description
                })
            });

            if (!response.ok) {
                alert('Failed to add goal. Please try again.');
                return;
            }

            const newGoal = await response.json();
            
            // "You have no active goals" message hatao (agar hai toh)
            const placeholder = goalsListContainer.querySelector('.goal-item-placeholder');
            if (placeholder) {
                placeholder.remove();
            }

            appendGoalToUI(newGoal); // Naya goal UI mein add karo
            goalInput.value = ''; // Input box khali karo

        } catch (error) {
            console.error('Error adding goal:', error);
        }
    });

    // Event Listener: "Delete" button par click (Event Delegation)
    goalsListContainer.addEventListener('click', async (event) => {
        if (event.target.classList.contains('delete-goal-btn')) {
            const goalElement = event.target.closest('.goal-item');
            const goalID = goalElement.dataset.id;

            if (!confirm('Are you sure you want to delete this goal?')) {
                return;
            }

            try {
                const response = await fetch(`http://127.0.0.1:5000/delete-goal/${goalID}`, {
                    method: 'DELETE'
                });

                if (!response.ok) {
                    alert('Failed to delete goal.');
                    return;
                }

                goalElement.remove(); // UI se hata do

            } catch (error) {
                console.error('Error deleting goal:', error);
            }
        }
    });
	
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

    // Page load hote hi goals fetch karo
    loadGoals();
});
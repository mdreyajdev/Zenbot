document.addEventListener('DOMContentLoaded', () => {

    const historyListContainer = document.getElementById('history-list-container');
    const userID = localStorage.getItem('userID');

    // Function: Backend se saara history fetch karna
    async function loadHistory() {
        if (!userID) {
            historyListContainer.innerHTML = '<div class="history-item-placeholder">Please login to see your history.</div>';
            return;
        }

        try {
            const response = await fetch(`http://127.0.0.1:5000/get-mood-history?userID=${userID}`);
            if (!response.ok) {
                historyListContainer.innerHTML = '<div class="history-item-placeholder">Failed to load history.</div>';
                return;
            }

            const historyLogs = await response.json();
            displayHistory(historyLogs);

        } catch (error) {
            console.error('Error loading history:', error);
            historyListContainer.innerHTML = '<div class="history-item-placeholder">Error loading history.</div>';
        }
    }

    // Function: History ko HTML mein render karna
    function displayHistory(logs) {
        historyListContainer.innerHTML = ''; // List ko khali karo

        if (logs.length === 0) {
            historyListContainer.innerHTML = '<div class="history-item-placeholder">You have no mood entries yet.</div>';
            return;
        }

        logs.forEach(log => {
            const logElement = document.createElement('div');
            logElement.className = 'history-item';
            
            // Date ko acche format mein dikhana
            const logDate = new Date(log.date);
            const formattedDate = logDate.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });

            logElement.innerHTML = `
                <div class="history-icon">${log.emoji}</div>
                <div class="history-details">
                    <h4>${log.mood}</h4>
                    <p>${formattedDate}</p>
                </div>
            `;
            historyListContainer.appendChild(logElement);
        });
    }

    // Page load hote hi history fetch karo
    loadHistory();
});
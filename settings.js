document.addEventListener('DOMContentLoaded', () => {

    const changePasswordForm = document.getElementById('change-password-form');
    const settingsMessage = document.getElementById('settings-message');
    const userID = localStorage.getItem('userID');

    // --- Change Password Logic ---
    if (changePasswordForm) {
        changePasswordForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            
            // Shuru mein message chupa do
            settingsMessage.style.display = 'none';

            // Form se values nikaalo
            const oldPassword = document.getElementById('old-password').value;
            const newPassword = document.getElementById('new-password').value;
            const confirmNewPassword = document.getElementById('confirm-new-password').value;

            // 1. Frontend check: Naya password match ho raha hai?
            if (newPassword !== confirmNewPassword) {
                showMessage('Error: New passwords do not match!', 'error');
                return;
            }

            if (!userID) {
                showMessage('Error: You are not logged in.', 'error');
                return;
            }

            // 2. Backend API ko call karo
            try {
                const response = await fetch('http://127.0.0.1:5000/change-password', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        userID: userID,
                        oldPassword: oldPassword,
                        newPassword: newPassword
                    })
                });

                const result = await response.json();

                if (response.ok) {
                    showMessage(result.message, 'success'); // "Password updated successfully!"
                    changePasswordForm.reset(); // Form ko khali kar do
                } else {
                    showMessage(result.message, 'error'); // "Error: Incorrect old password!"
                }

            } catch (error) {
                console.error('Password change error:', error);
                showMessage('An error occurred. Please try again.', 'error');
            }
        });
    }

    // Helper function (message dikhane ke liye)
    function showMessage(message, type) {
        settingsMessage.textContent = message;
        settingsMessage.className = `settings-message ${type}`; // 'success' ya 'error'
        settingsMessage.style.display = 'block';
    }


    // --- Logout Logic ---
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (event) => {
            event.preventDefault(); 
            localStorage.removeItem('userID');
            localStorage.removeItem('username');
            alert('You have been logged out.');
            window.location.href = 'login.html';
        });
    }

});
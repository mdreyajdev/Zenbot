console.log("auth.js LOADED!");
// Yeh code tab chalega jab 'register.html' ya 'login.html' load hoga
document.addEventListener('DOMContentLoaded', () => {

    // Register Form ka logic
    const registerForm = document.getElementById('register-form');
    
    if (registerForm) { // Agar page par register form hai toh...
	    const registerErrorMsg = document.getElementById('register-error-msg');
        
        registerForm.addEventListener('submit', async (event) => {
            // 1. Form ko submit hone se rokein
            event.preventDefault(); 
			registerErrorMsg.style.display = 'none';

            // 2. Form se values nikaalein
            const username = document.getElementById('username').value;
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirm-password').value;

            // 3. Frontend par check karein ki password match ho rahe hain ya nahi
            if (password !== confirmPassword) {
                registerErrorMsg.textContent = "Passwords do not match!";
                registerErrorMsg.style.display = 'block';
                return; // Function ko yahin rok dein
            }

            // 4. Backend ko bhejne ke liye data taiyaar karein
            const userData = {
                username: username,
                email: email,
                password: password
            };

            // 5. Backend API ko call karein (Fetch API)
            try {
                const response = await fetch('http://127.0.0.1:5000/register', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(userData) // Data ko JSON string mein convert karein
                });

                const result = await response.json(); // Backend se response lein

                if (response.ok) { // response.ok matlab status code 200-299 hai
                    alert(result.message); // "User registered successfully!"
                    window.location.href = 'login.html'; // Register hone ke baad login page par bhej dein
                } else {
                    registerErrorMsg.textContent = result.message; // "Error: Email already exists!"
                    registerErrorMsg.style.display = 'block'; // "Error: Email already exists!"
                }

            } catch (error) {
                console.error('Registration error:', error);
                registerErrorMsg.textContent = 'An error occurred. Please try again.';
                registerErrorMsg.style.display = 'block';
            }
        });
    }

   // (Aapka registerForm ka logic yahan oopar hai)

    // --- Login Form ka logic ---
    const loginForm = document.getElementById('login-form');
    
    if (loginForm) { // Agar page par login form hai toh...
	
	    const loginErrorMsg = document.getElementById('login-error-msg');
        
        loginForm.addEventListener('submit', async (event) => {
            // 1. Form ko submit hone se rokein
            event.preventDefault();
			loginErrorMsg.style.display = 'none'; // Purana error

            // 2. Form se values nikaalein
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;

            // 3. Backend ko bhejne ke liye data taiyaar karein
            const loginData = {
                email: email,
                password: password
            };

            // 4. Backend API ko call karein
            try {
                const response = await fetch('http://127.0.0.1:5000/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(loginData)
                });

                const result = await response.json();

                if (response.ok) {
                     // "Login successful!"
                    
                    // --- ZAROORI ---
                    // User ki ID aur Naam ko browser ki local storage mein save karein
                    // Taaki hum dashboard par iska use kar sakein
                    localStorage.setItem('userID', result.userID);
                    localStorage.setItem('username', result.username);
					localStorage.setItem('is_admin', result.is_admin);

                    // Login hone ke baad dashboard page par bhej dein
                    window.location.href = 'dashboard.html'; 
                } else {
                   loginErrorMsg.textContent = result.message; // Error text set karo
                    loginErrorMsg.style.display = 'block'; // Aur error dikha do
                }

            } catch (error) {
                console.error('Login error:', error);
                alert('An error occurred. Please try again.');
            }
        });
    }

}); // <-- Yeh 'DOMContentLoaded' ka closing bracket hai
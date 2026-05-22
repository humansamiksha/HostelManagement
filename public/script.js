document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const errorMsg = document.getElementById('errorMessage');

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            const submitBtn = loginForm.querySelector('button');

            try {
                submitBtn.textContent = 'Logging in...';
                submitBtn.disabled = true;

                // For testing frontend without backend running immediately, we can simulate.
                // But let's wire it up for the actual backend API we built.
                const response = await fetch('/api/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ username, password })
                });

                const data = await response.json();

                if (data.success) {
                    // Store user session info
                    localStorage.setItem('user_id', data.user_id);
                    localStorage.setItem('role', data.role);
                    
                    // Redirect based on role
                    if (data.role === 'admin') {
                        window.location.href = 'admin.html';
                    } else {
                        window.location.href = 'student.html';
                    }
                } else {
                    errorMsg.textContent = data.message || 'Invalid username or password.';
                }
            } catch (error) {
                console.error("Login error", error);
                errorMsg.textContent = 'Failed to connect to the server. Make sure backend is running.';
            } finally {
                submitBtn.textContent = 'Login';
                submitBtn.disabled = false;
            }
        });
    }

    // Logout functionality
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.clear();
            window.location.href = 'index.html';
        });
    }
});

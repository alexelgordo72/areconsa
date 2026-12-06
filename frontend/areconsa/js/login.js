const API_URL = `/api/auth`;

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm') || document.querySelector('form');
    
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const emailInput = document.getElementById('email') || document.querySelector('input[type="email"]');
            const passwordInput = document.getElementById('password') || document.querySelector('input[type="password"]');
            const alertBox = document.getElementById('alertBox') || document.getElementById('error') || document.querySelector('.alert');

            const email = emailInput ? emailInput.value.trim() : '';
            const password = passwordInput ? passwordInput.value : '';

            try {
                const res = await fetch(`${API_URL}/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });

                // Si la respuesta no es JSON, capturar el error
                const contentType = res.headers.get('content-type');
                if (!contentType || !contentType.includes('application/json')) {
                    throw new Error('El servidor respondió con HTML en lugar de JSON. Verifica la URL de la API.');
                }

                const data = await res.json();

                if (res.ok && data.token) {
                    localStorage.setItem('token', data.token);
                    localStorage.setItem('user', JSON.stringify(data.usuario || data.user));
                    window.location.href = 'gestion_operativa.html';
                } else {
                    alert(data.error || 'Credenciales inválidas');
                }
            } catch (err) {
                console.error('Error en login:', err);
                alert('Error al conectar con el servidor: ' + err.message);
            }
        });
    }
});

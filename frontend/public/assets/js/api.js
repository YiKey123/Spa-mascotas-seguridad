/**
 * Servicio de API
 * Maneja todas las comunicaciones con el backend
 */

class ApiService {
    constructor() {
        this.baseURL = 'http://localhost/pet-spa/api';
        this.timeout = 30000;
    }

    /**
     * Método HTTP genérico
     */
    async request(method, endpoint, data = null) {
        try {
            const token = localStorage.getItem('token');
            const options = {
                method,
                headers: {
                    'Content-Type': 'application/json',
                },
                timeout: this.timeout,
            };

            // Agrega token JWT si existe
            if (token) {
                options.headers['Authorization'] = `Bearer ${token}`;
            }

            if (data) {
                options.body = JSON.stringify(data);
            }

            const response = await fetch(`${this.baseURL}${endpoint}`, options);
            const responseData = await response.json();

            // Si el token expiró, limpia la sesión
            if (response.status === 401) {
                this.clearAuth();
                try { window.location.hash = '/login'; } catch(e) { window.location.href = '/pet-spa/#/login'; }
            }

            return {
                status: response.status,
                ok: response.ok,
                ...responseData
            };

        } catch (error) {
            console.error('API Error:', error);
            return {
                success: false,
                message: 'Error de conexión',
                error: error.message
            };
        }
    }

    /**
     * GET
     */
    async get(endpoint) {
        const token = localStorage.getItem('token');
        const response = await fetch(`${this.baseURL}${endpoint}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        const responseData = await response.json();

        if (response.status === 401) {
            this.clearAuth();
            try { window.location.hash = '/login'; } catch(e) { window.location.href = '/pet-spa/#/login'; }
        }

        return {
            status: response.status,
            ok: response.ok,
            ...responseData
        };
    }

    /**
     * POST
     */
    post(endpoint, data) {
        return this.request('POST', endpoint, data);
    }

    /**
     * PATCH
     */
    patch(endpoint, data) {
        return this.request('PATCH', endpoint, data);
    }

    /**
     * DELETE
     */
    delete(endpoint) {
        return this.request('DELETE', endpoint);
    }

    /**
     * ========== AUTENTICACIÓN ==========
     */

    async register(data) {
        return this.post('/auth/register', data);
    }

    async login(email, password) {
        return this.post('/auth/login', { email, password });
    }

    async refreshToken() {
        const refreshToken = this.getRefreshToken();
        if (!refreshToken) {
            this.clearAuth();
            return { success: false };
        }
        return this.post('/auth/refresh', { refresh_token: refreshToken });
    }

    async logout() {
        const result = await this.post('/auth/logout', {});
        this.clearAuth();
        return result;
    }

    async verifyEmail(token) {
        return this.get(`/auth/verify-email?token=${token}`);
    }

    async verifyEmailCode(email, code) {
        return this.post('/auth/verify-code', { email, code });
    }

    async resendVerificationEmail(email) {
        return this.post('/auth/resend-verification', { email });
    }

    async requestPasswordReset(email) {
        return this.post('/auth/forgot-password', { email });
    }

    async resetPassword(token, password, passwordConfirmation) {
        return this.post('/auth/reset-password', {
            token,
            password,
            password_confirmation: passwordConfirmation
        });
    }

    async changePassword(currentPassword, newPassword, newPasswordConfirmation) {
        return this.post('/auth/change-password', {
            current_password: currentPassword,
            new_password: newPassword,
            new_password_confirmation: newPasswordConfirmation
        });
    }

    async setup2FA() {
        return this.post('/auth/2fa/setup', {});
    }

    async verify2FA(code) {
        return this.post('/auth/2fa/verify', { code });
    }

    /**
     * ========== USUARIOS ==========
     */

    async getProfile() {
        return this.get('/users/me');
    }

    async updateProfile(data) {
        return this.patch('/users/me', data);
    }

    async getAllUsers(rolFilter = null) {
        const token = localStorage.getItem('token') || this.getToken();
        if (!token) {
            return {
                success: false,
                message: 'Token no proporcionado',
                errors: { auth: 'No hay sesión activa' }
            };
        }

        let endpoint = '/users';
        if (rolFilter) {
            endpoint += `?rol=${rolFilter}`;
        }

        try {
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + token
                }
            });

            const responseData = await response.json();

            if (response.status === 401) {
                this.clearAuth();
                try { window.location.hash = '/login'; } catch(e) { window.location.href = '/pet-spa/#/login'; }
            }

            return {
                status: response.status,
                ok: response.ok,
                ...responseData
            };
        } catch (error) {
            console.error('API Error (getAllUsers):', error);
            return {
                success: false,
                message: 'Error de conexión',
                error: error.message
            };
        }
    }

    async createStaff(data) {
        return this.post('/users/create-staff', data);
    }

    async changeUserStatus(usuarioId, activo) {
        return this.patch(`/users/${usuarioId}/status`, { activo });
    }

    async updateUser(usuarioId, data) {
        return this.patch(`/users/${usuarioId}`, data);
    }

    /**
     * ========== SESIONES ==========
     */

    async getActiveSessions() {
        return this.get('/sessions/me');
    }

    async removeSession(sessionId) {
        return this.delete(`/sessions/${sessionId}`);
    }

    /**
     * ========== UTILIDADES ==========
     */

    setToken(token, refreshToken) {
        console.log('setToken llamado con:', token);
        localStorage.setItem('token', token);
        localStorage.setItem('access_token', token);
        if (refreshToken) {
            localStorage.setItem('refresh_token', refreshToken);
        }
    }

    getToken() {
        return localStorage.getItem('token') || localStorage.getItem('access_token');
    }

    getRefreshToken() {
        return localStorage.getItem('refresh_token');
    }

    isAuthenticated() {
        return !!this.getToken();
    }

    clearAuth() {
        localStorage.removeItem('token');
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
    }

    setUser(user) {
        localStorage.setItem('user', JSON.stringify(user));
    }

    getUser() {
        const user = localStorage.getItem('user');
        return user ? JSON.parse(user) : null;
    }
}

// Instancia global
const api = new ApiService();

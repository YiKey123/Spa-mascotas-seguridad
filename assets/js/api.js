/**
 * Servicio de API
 * Maneja todas las comunicaciones con el backend
 */

class ApiService {
    constructor() {
        this.baseURL = 'http://localhost/pet-spa/api';
        this.timeout = 30000;
    }

    async refreshSession() {
        const refreshToken = this.getRefreshToken();
        if (!refreshToken) {
            return false;
        }

        try {
            const response = await fetch(`${this.baseURL}/auth/refresh`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ refresh_token: refreshToken })
            });

            const responseData = await response.json();
            if (!response.ok || !responseData.success) {
                return false;
            }

            const refreshed = responseData.data || {};
            const newToken = refreshed.access_token || refreshed.token || null;
            const newRefreshToken = refreshed.refresh_token || refreshToken;

            if (newToken) {
                this.setToken(newToken, newRefreshToken);
            }

            return !!newToken;
        } catch (error) {
            console.error('Refresh session error:', error);
            return false;
        }
    }

    handleUnauthorized() {
        this.clearAuth();
        try {
            window.location.hash = '/login';
        } catch (e) {
            window.location.href = '/pet-spa/#/login';
        }

        return {
            success: false,
            unauthorized: true,
            message: 'Sesión expirada'
        };
    }

    /**
     * Método HTTP genérico
     */
    async request(method, endpoint, data = null, retryOn401 = true) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        try {
            const token = localStorage.getItem('token');
            const options = {
                method,
                headers: {
                    'Content-Type': 'application/json',
                },
                signal: controller.signal,
            };

            // Agrega token JWT si existe
            if (token) {
                options.headers['Authorization'] = `Bearer ${token}`;
            }

            if (data && !(data instanceof FormData)) {
                options.body = JSON.stringify(data);
            }

            if (data instanceof FormData) {
                delete options.headers['Content-Type'];
                options.body = data;
            }

            const response = await fetch(`${this.baseURL}${endpoint}`, options);
            const responseData = await response.json();

            if (response.status === 401) {
                // Si no hay token en almacenamiento o la petición fue de login,
                // no tratamos esto como "sesión expirada" sino como credenciales inválidas.
                if (!token || endpoint === '/auth/login') {
                    return {
                        status: response.status,
                        ok: response.ok,
                        ...responseData
                    };
                }

                if (retryOn401 && await this.refreshSession()) {
                    return this.request(method, endpoint, data, false);
                }

                return this.handleUnauthorized();
            }

            return {
                status: response.status,
                ok: response.ok,
                ...responseData
            };

        } catch (error) {
            if (error && error.name === 'AbortError') {
                return {
                    success: false,
                    message: 'La solicitud tardó demasiado en responder',
                    error: 'timeout'
                };
            }
            console.error('API Error:', error);
            return {
                success: false,
                message: 'Error de conexión',
                error: error.message
            };
        } finally {
            clearTimeout(timeoutId);
        }
    }

    /**
     * GET
     */
    async get(endpoint, retryOn401 = true) {
        const token = localStorage.getItem('token');
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        try {
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                signal: controller.signal
            });

            let text = '';
            try {
                text = await response.text();
            } catch (readError) {
                console.error('API Error reading response text:', readError);
            }

            let responseData = {};
            if (text) {
                try {
                    responseData = JSON.parse(text);
                } catch (parseError) {
                    console.error('API Error parsing JSON:', parseError, 'raw:', text);
                    return {
                        success: false,
                        status: response.status,
                        ok: response.ok,
                        message: 'Respuesta inválida del servidor',
                        error: parseError.message,
                        rawResponse: text
                    };
                }
            }

            if (response.status === 401) {
                if (retryOn401 && await this.refreshSession()) {
                    return this.get(endpoint, false);
                }

                return this.handleUnauthorized();
            }

            return {
                status: response.status,
                ok: response.ok,
                ...responseData
            };
        } catch (error) {
            if (error && error.name === 'AbortError') {
                return {
                    success: false,
                    message: 'La solicitud tardó demasiado en responder',
                    error: 'timeout'
                };
            }

            console.error('API Error (get):', error);
            return {
                success: false,
                message: 'Error de conexión',
                error: error.message
            };
        } finally {
            clearTimeout(timeoutId);
        }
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
     * POST con FormData
     */
    async postFormData(endpoint, formData) {
        const token = localStorage.getItem('token');
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        try {
            const headers = {};
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            const response = await fetch(`${this.baseURL}${endpoint}`, {
                method: 'POST',
                headers,
                body: formData,
                signal: controller.signal
            });

            const responseData = await response.json();

            if (response.status === 401) {
                return this.handleUnauthorized();
            }

            return {
                status: response.status,
                ok: response.ok,
                ...responseData
            };
        } catch (error) {
            if (error && error.name === 'AbortError') {
                return {
                    success: false,
                    message: 'La solicitud tardó demasiado en responder',
                    error: 'timeout'
                };
            }

            console.error('API Error (postFormData):', error);
            return {
                success: false,
                message: 'Error de conexión',
                error: error.message
            };
        } finally {
            clearTimeout(timeoutId);
        }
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

    async getClienteMascotas() {
        return this.get('/cliente/mascotas');
    }

    async createClienteMascota(data) {
        return this.post('/cliente/mascotas', data);
    }

    async getClienteCitaFormOptions() {
        return this.get('/cliente/citas/form-options');
    }

    async createClienteCita(data) {
        return this.post('/cliente/citas', data);
    }

    async getClienteCitas() {
        return this.get('/cliente/citas');
    }

    async getClienteNotificaciones() {
        return this.get('/cliente/notificaciones');
    }

    async cancelClienteCita(citaId, motivo) {
        return this.patch(`/cliente/citas/${citaId}/cancelar`, { motivo });
    }

    async updateClienteMascota(mascotaId, data) {
        return this.patch(`/cliente/mascotas/${mascotaId}`, data);
    }

    async deleteClienteMascota(mascotaId) {
        return this.delete(`/cliente/mascotas/${mascotaId}`);
    }

    async getReceptionCitas() {
        return this.get('/recepcion/citas');
    }

    async getReceptionCitaFormOptions() {
        return this.get('/recepcion/citas/form-options');
    }

    async getAdminReportes() {
        return this.get('/admin/reportes');
    }

    async getReceptionClientes() {
        return this.get('/recepcion/clientes');
    }

    async getReceptionMascotasByCliente(clienteId) {
        return this.get(`/recepcion/clientes/${clienteId}/mascotas`);
    }

    async createReceptionCliente(data) {
        return this.post('/recepcion/clientes', data);
    }

    async createReceptionMascota(data) {
        return this.post('/recepcion/mascotas', data);
    }

    async getHorariosDisponibilidad() {
        return this.get('/horarios/disponibilidad');
    }

    async getHorariosGroomers() {
        return this.get('/horarios/groomers');
    }

    async createHorariosDisponibilidad(data) {
        return this.post('/horarios/disponibilidad', data);
    }

    async updateHorariosDisponibilidad(id, data) {
        return this.patch(`/horarios/disponibilidad/${id}`, data);
    }

    async getHorariosBloqueos() {
        return this.get('/horarios/bloqueos');
    }

    async createHorarioBloqueo(data) {
        return this.post('/horarios/bloqueos', data);
    }

    async confirmReceptionCita(citaId) {
        return this.patch(`/recepcion/citas/${citaId}/confirm`, {});
    }

    async cancelReceptionCita(citaId) {
        return this.patch(`/recepcion/citas/${citaId}/cancel`, {});
    }

    async reprogramarReceptionCita(citaId, nuevaFechaHoraInicio) {
        return this.patch(`/recepcion/citas/${citaId}/reprogramar`, {
            nueva_fecha_hora_inicio: nuevaFechaHoraInicio
        });
    }

    async createReceptionCita(data) {
        return this.post('/recepcion/citas', data);
    }

    async createReceptionPago(data) {
        return this.post('/recepcion/pagos', data);
    }

    async getReceptionPagos() {
        return this.get('/recepcion/pagos');
    }

    async getReceptionPago(pagoId) {
        return this.get(`/recepcion/pagos/${pagoId}`);
    }

    // ===== SERVICIOS (Configuración de Precios) =====
    async getServicios() {
        return this.get('/admin/servicios');
    }

    async createServicio(data) {
        return this.post('/admin/servicios', data);
    }

    async updateServicio(servicioId, data) {
        return this.patch(`/admin/servicios/${servicioId}`, data);
    }

    async updateServicioEstado(servicioId, activo) {
        return this.patch(`/admin/servicios/${servicioId}/estado`, { activo });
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

    // ========== GROOMER ENDPOINTS ==========

    async getGroomerCitas() {
        return this.get('/groomer/citas');
    }

    async closeGroomerService(citaId) {
        return this.patch(`/groomer/citas/${citaId}/cerrar`, {});
    }

    async getGroomerFichaTecnica(citaId) {
        return this.get(`/groomer/citas/${citaId}/ficha`);
    }

    async saveGroomerFichaTecnica(citaId, data) {
        const existing = await this.get(`/groomer/citas/${citaId}/ficha`);
        
        if (existing.success && existing.data) {
            // Ficha existe, actualizar
            return this.patch(`/groomer/citas/${citaId}/ficha`, data);
        } else {
            // Ficha no existe, crear
            return this.post(`/groomer/citas/${citaId}/ficha`, data);
        }
    }

    async getGroomerFichasActivas() {
        return this.get('/groomer/fichas-activas');
    }

    async getChecklistItems(fichaId) {
        return this.get(`/groomer/fichas/${fichaId}/checklist`);
    }

    async updateChecklistItem(tareaId, data) {
        return this.patch(`/groomer/checklist/${tareaId}`, data);
    }

    async getGroomerFotos() {
        return this.get('/groomer/fotos');
    }

    async uploadGroomerFoto(formData) {
        return this.postFormData('/groomer/fotos', formData);
    }

    async getGroomerInsumos() {
        return this.get('/groomer/insumos');
    }

    async getGroomerProductosInsumo() {
        return this.get('/groomer/productos');
    }

    async getCatalogo() {
        return this.get('/cliente/catalogo');
    }

    async createGroomerInsumo(data) {
        return this.post('/groomer/insumos', data);
    }
}

// Instancia global
const api = new ApiService();

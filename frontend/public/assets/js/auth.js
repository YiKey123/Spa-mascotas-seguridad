/**
 * Sistema de Autenticación en Frontend
 */

class Auth {
    /**
     * Verifica si está autenticado
     */
    static isAuthenticated() {
        return api.isAuthenticated();
    }

    /**
     * Obtiene el usuario actual
     */
    static getUser() {
        return api.getUser();
    }

    /**
     * Obtiene el token JWT
     */
    static getToken() {
        return api.getToken();
    }

    /**
     * Tiene rol específico
     */
    static hasRole(roleName) {
        const user = this.getUser();
        if (!user) return false;

        const roles = {
            'administrador': 1,
            'recepcion': 2,
            'groomer': 3,
            'cliente': 4
        };

        return Number(user.rol_id) === roles[roleName];
    }

    /**
     * Tiene alguno de varios roles
     */
    static hasAnyRole(roleNames) {
        return roleNames.some(role => this.hasRole(role));
    }

    /**
     * Login
     */
    static async login(email, password) {
        const result = await api.login(email, password);
        console.log('result completo:', JSON.stringify(result));
        console.log('result.data:', JSON.stringify(result.data));
        console.log('token encontrado:', result?.data?.access_token);

        // Soporta múltiples formas de respuesta del backend
        const payload = result && result.data ? result.data : result;
        const token = payload?.access_token || payload?.token || null;

        if (token) {
            const refreshToken =
                (payload && payload.refresh_token) ||
                (result && result.refresh_token) ||
                null;

            api.setToken(token, refreshToken);

            const userPayload = {
                id_usuario: payload.usuario_id,
                nombre_completo: payload.nombre_completo,
                email: payload.email,
                rol_id: payload.rol_id
            };

            if (userPayload && (userPayload.id_usuario || userPayload.email)) {
                api.setUser(userPayload);
            }
        }

        return payload || result;
    }

    /**
     * Logout
     */
    static async logout() {
        const result = await api.logout();
        return result;
    }

    /**
     * Registrar
     */
    static async register(data) {
        const result = await api.register(data);
        return result.data || result;
    }

    /**
     * Verificar email
     */
    static async verifyEmail(token) {
        const result = await api.verifyEmail(token);
        return result.data || result;
    }

    /**
     * Verificar email por código numérico
     */
    static async verifyCode(email, code) {
        const result = await api.verifyEmailCode(email, code);
        return result.data || result;
    }

    /**
     * Reenviar verificación
     */
    static async resendVerification(email) {
        const result = await api.resendVerificationEmail(email);
        return result.data || result;
    }

    /**
     * Solicitar recuperación
     */
    static async forgotPassword(email) {
        const result = await api.requestPasswordReset(email);
        return result.data || result;
    }

    /**
     * Reestablecer contraseña
     */
    static async resetPassword(token, password, passwordConfirm) {
        const result = await api.resetPassword(token, password, passwordConfirm);
        return result.data || result;
    }

    /**
     * Cambiar contraseña
     */
    static async changePassword(currentPassword, newPassword, newPasswordConfirm) {
        const result = await api.changePassword(currentPassword, newPassword, newPasswordConfirm);
        return result.data || result;
    }
}

/**
 * Auth — Authentication & Authorization Module
 * 
 * Provides mock authentication using DataService for user lookup and session
 * management. Supports role-based access control (hr / broker) and automatic
 * redirects for unauthenticated or unauthorized users.
 * 
 * Session is stored in localStorage key `hf_current_user` (user ID string).
 * 
 * Dependencies: DataService (from services.js)
 */
const Auth = {

    /**
     * Authenticate a user with email and password.
     * On success, stores the user ID in localStorage and returns the user object.
     * @param {string} email - User email address
     * @param {string} password - User password
     * @returns {{ success: boolean, user?: object, error?: string }}
     */
    login(email, password) {
        const user = DataService.authenticate(email, password);

        if (user) {
            DataService.setCurrentUser(user.id);
            return { success: true, user };
        }

        return { success: false, error: 'Invalid email or password' };
    },

    /**
     * Log out the current user.
     * Clears the session from localStorage and redirects to the login page.
     * Redirect path accounts for whether the current page is inside /pages/.
     */
    logout() {
        DataService.clearCurrentUser();

        // Determine correct redirect path based on current location
        const path = window.location.pathname;
        if (path.includes('/pages/')) {
            window.location.href = '../index.html';
        } else {
            window.location.href = 'index.html';
        }
    },

    /**
     * Get the currently logged-in user object.
     * @returns {object|null} The user object, or null if not logged in.
     */
    getCurrentUser() {
        return DataService.getCurrentUser();
    },

    /**
     * Check if a user is currently authenticated.
     * @returns {boolean} True if a user session exists.
     */
    isAuthenticated() {
        return !!Auth.getCurrentUser();
    },

    /**
     * Require authentication — redirects to login if not authenticated.
     * Call this at the top of every protected page's initialization.
     * @returns {object} The authenticated user object.
     */
    requireAuth() {
        const user = Auth.getCurrentUser();

        if (!user) {
            const path = window.location.pathname;
            if (path.includes('/pages/')) {
                window.location.href = '../index.html';
            } else {
                window.location.href = 'index.html';
            }
            return null;
        }

        return user;
    },

    /**
     * Require a specific role — redirects to the appropriate dashboard if
     * the current user's role does not match.
     * @param {string} role - Required role ('hr' or 'broker')
     * @returns {object} The authenticated user object.
     */
    requireRole(role) {
        const user = Auth.requireAuth();

        if (!user) return null;

        if (user.role !== role) {
            // Redirect to the user's own dashboard
            if (user.role === 'hr') {
                window.location.href = 'hr-dashboard.html';
            } else if (user.role === 'broker') {
                window.location.href = 'broker-dashboard.html';
            }
            return null;
        }

        return user;
    },

    /**
     * Get the broker ID for the currently logged-in broker user.
     * Returns null if the current user is not a broker or no broker record exists.
     * @returns {string|null} The broker ID (e.g. 'BRK001'), or null.
     */
    getBrokerId() {
        const user = Auth.getCurrentUser();

        if (!user) return null;

        const broker = DataService.getBrokerForUser(user.id);
        return broker ? broker.id : null;
    }
};

/**
 * HireFlow - Utility Functions
 * 
 * General helper utilities for string formatting, dates, currency, validation,
 * pagination, and status badge styling across the application.
 */

const Utils = {
    /**
     * Generates the next sequential ID with a given prefix from a list of existing items.
     * @param {string} prefix - The prefix string (e.g. 'CND', 'APP', 'JOB', 'USR', 'BRK')
     * @param {Array<Object|string>} existingItems - Array of objects with an 'id' property or ID strings
     * @returns {string} Next sequential ID (e.g. 'CND031')
     */
    generateId(prefix, existingItems = []) {
        let maxNum = 0;
        const regex = new RegExp(`^${prefix}(\\d+)$`, 'i');

        existingItems.forEach(item => {
            const id = typeof item === 'string' ? item : (item && item.id ? item.id : '');
            const match = String(id).match(regex);
            if (match) {
                const num = parseInt(match[1], 10);
                if (!isNaN(num) && num > maxNum) {
                    maxNum = num;
                }
            }
        });

        const nextNum = maxNum + 1;
        return `${prefix}${String(nextNum).padStart(3, '0')}`;
    },

    /**
     * Formats an ISO date string into a user-friendly date format (e.g. 'Jun 15, 2024').
     * @param {string} dateStr - Date string in YYYY-MM-DD or ISO format
     * @returns {string} Formatted date string
     */
    formatDate(dateStr) {
        if (!dateStr) return '';
        if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
            const [year, month, day] = dateStr.split('-').map(Number);
            const date = new Date(year, month - 1, day);
            return date.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            });
        }
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return String(dateStr);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    },

    /**
     * Formats an ISO date-time string into date and time (e.g. 'Nov 27, 2024 2:30 PM').
     * @param {string} dateStr - ISO date string
     * @returns {string} Formatted date and time string
     */
    formatDateTime(dateStr) {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return String(dateStr);
        const datePart = date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
        const timePart = date.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
        return `${datePart} ${timePart}`;
    },

    /**
     * Formats a numeric amount as USD currency with commas (e.g. '$120,000').
     * @param {number|string} amount - Number or numeric string
     * @returns {string} Formatted currency string
     */
    formatCurrency(amount) {
        if (amount === undefined || amount === null || isNaN(Number(amount))) return '$0';
        return '$' + Number(amount).toLocaleString('en-US', { maximumFractionDigits: 0 });
    },

    /**
     * Maps an application or entity status code to a readable label.
     * @param {string} status - Status code
     * @returns {string} Human-readable status label
     */
    getStatusLabel(status) {
        const labels = {
            submitted: 'Submitted',
            under_review: 'Under Review',
            shortlisted: 'Shortlisted',
            interview: 'Interview Scheduled',
            accepted: 'Accepted',
            rejected: 'Rejected',
            training: 'Training',
            hired: 'Hired',
            withdrawn: 'Withdrawn',
            active: 'Active',
            inactive: 'Inactive',
            open: 'Open',
            closed: 'Closed'
        };
        if (labels[status]) return labels[status];
        if (!status) return '';
        return String(status).replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    },

    /**
     * Maps a status code to its corresponding CSS badge class suffix.
     * @param {string} status - Status code
     * @returns {string} CSS class suffix
     */
    getStatusClass(status) {
        const classes = {
            submitted: 'submitted',
            under_review: 'review',
            shortlisted: 'shortlisted',
            interview: 'interview',
            accepted: 'accepted',
            rejected: 'rejected',
            training: 'training',
            hired: 'hired',
            withdrawn: 'withdrawn',
            active: 'active',
            inactive: 'inactive',
            open: 'open',
            closed: 'closed'
        };
        return classes[status] || 'submitted';
    },

    /**
     * Generates an HTML badge element for a given status.
     * @param {string} status - Status code
     * @returns {string} HTML string representing the badge
     */
    getStatusBadge(status) {
        const badgeClass = Utils.getStatusClass(status);
        const label = Utils.getStatusLabel(status);
        return `<span class="badge badge-${badgeClass}">${label}</span>`;
    },

    /**
     * Returns a paginated slice of an array with metadata.
     * @param {Array<any>} array - Source array
     * @param {number} [page=1] - 1-based page index
     * @param {number} [perPage=10] - Items per page
     * @returns {{ data: Array<any>, totalPages: number, currentPage: number, total: number }} Pagination result
     */
    paginate(array = [], page = 1, perPage = 10) {
        const total = array.length;
        const totalPages = Math.max(1, Math.ceil(total / perPage));
        const currentPage = Math.min(Math.max(1, parseInt(page, 10) || 1), totalPages);
        const startIndex = (currentPage - 1) * perPage;
        const endIndex = startIndex + perPage;
        const data = array.slice(startIndex, endIndex);

        return {
            data,
            totalPages,
            currentPage,
            total
        };
    },

    /**
     * Escapes HTML entities to prevent XSS attacks.
     * @param {string} str - Raw string
     * @returns {string} Sanitized string
     */
    escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    },

    /**
     * Extracts 2-letter uppercase initials from a full name (first and last word).
     * @param {string} name - Full name
     * @returns {string} Initials string (e.g. 'John Doe' -> 'JD')
     */
    getInitials(name) {
        if (!name) return '';
        const words = String(name).trim().split(/\s+/).filter(Boolean);
        if (words.length === 0) return '';
        if (words.length === 1) return words[0].substring(0, 2).toUpperCase();
        return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
    },

    /**
     * Validates an email address format using regular expression.
     * @param {string} email - Email address
     * @returns {boolean} True if email is valid
     */
    validateEmail(email) {
        if (!email) return false;
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(String(email).trim());
    },

    /**
     * Validates a phone number allowing digits, spaces, hyphens, plus signs, and parentheses.
     * @param {string} phone - Phone number
     * @returns {boolean} True if phone format is valid
     */
    validatePhone(phone) {
        if (!phone) return false;
        const cleaned = String(phone).trim();
        const re = /^[+]?[(]?[0-9]{1,4}[)]?[-\s./0-9]{6,16}$/;
        return re.test(cleaned) && (cleaned.replace(/\D/g, '').length >= 7);
    },

    /**
     * Creates a debounced version of a function that delays execution until after wait milliseconds.
     * @param {Function} fn - Function to debounce
     * @param {number} [delay=300] - Delay in milliseconds
     * @returns {Function} Debounced function
     */
    debounce(fn, delay = 300) {
        let timeoutId;
        return function(...args) {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => fn.apply(this, args), delay);
        };
    }
};

// Make globally accessible
window.Utils = Utils;

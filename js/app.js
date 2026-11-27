/**
 * App — Shared Application UI Module
 * 
 * Provides core UI functionality used across all protected pages:
 * - Page initialization (data, auth, navigation, user menu)
 * - Toast notification system (success, error, warning, info)
 * - Modal management (open, close, close all)
 * - Confirmation dialog
 * - Pagination rendering with ellipsis logic
 * 
 * Dependencies: initializeData (data.js), Auth (auth.js), Navigation (navigation.js)
 */
const App = {

    /**
     * Initialize the application.
     * Must be called at the top of every protected page's script.
     * 
     * 1. Initializes demo data in localStorage
     * 2. Requires authentication (redirects if not logged in)
     * 3. Builds sidebar navigation
     * 4. Sets up user menu, sidebar toggle, and modal overlay close
     * 
     * @returns {object|null} The authenticated user object, or null if redirected.
     */
    init() {
        // 1. Initialize demo data
        initializeData();

        // 2. Require authentication — redirects to login if not logged in
        const user = Auth.requireAuth();
        if (!user) return null;

        // 3. Build sidebar navigation
        Navigation.init();

        // 4. Set up user avatar and name in the top bar
        const userAvatar = document.getElementById('userAvatar');
        const userName = document.getElementById('userName');

        if (userAvatar) {
            userAvatar.textContent = user.avatar || Utils.getInitials(user.name);
        }
        if (userName) {
            userName.textContent = user.name;
        }

        // 5. Set up user dropdown toggle
        const userMenu = document.getElementById('userMenu');
        const userDropdown = document.getElementById('userDropdown');

        if (userMenu && userDropdown) {
            userMenu.addEventListener('click', (e) => {
                e.stopPropagation();
                userDropdown.classList.toggle('show');
            });

            // Close dropdown when clicking outside
            document.addEventListener('click', (e) => {
                if (!userMenu.contains(e.target)) {
                    userDropdown.classList.remove('show');
                }
            });
        }

        // 6. Set up logout button in user dropdown
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', (e) => {
                e.preventDefault();
                Auth.logout();
            });
        }

        // 7. Set up sidebar toggle for mobile
        const sidebarToggle = document.getElementById('sidebarToggle');
        const sidebar = document.getElementById('sidebar');
        const sidebarOverlay = document.getElementById('sidebarOverlay');

        if (sidebarToggle && sidebar) {
            sidebarToggle.addEventListener('click', () => {
                sidebar.classList.toggle('active');
                if (sidebarOverlay) {
                    sidebarOverlay.classList.toggle('active');
                }
            });
        }

        // 8. Close sidebar when overlay is clicked
        if (sidebarOverlay) {
            sidebarOverlay.addEventListener('click', () => {
                if (sidebar) sidebar.classList.remove('active');
                sidebarOverlay.classList.remove('active');
            });
        }

        // 9. Close modals when clicking on the overlay (outside the .modal)
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-overlay')) {
                e.target.classList.remove('active');
            }
        });

        // Return the authenticated user
        return user;
    },

    /**
     * Display a toast notification.
     * @param {string} message - The message to display.
     * @param {string} [type='info'] - Toast type: 'success', 'error', 'warning', or 'info'.
     */
    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        // Map toast types to icons and colors
        const toastConfig = {
            success: { icon: 'fa-check-circle',       color: 'var(--success)' },
            error:   { icon: 'fa-exclamation-circle',  color: 'var(--danger)' },
            warning: { icon: 'fa-exclamation-triangle', color: 'var(--warning)' },
            info:    { icon: 'fa-info-circle',          color: 'var(--info)' }
        };

        const config = toastConfig[type] || toastConfig.info;

        // Create the toast element
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <i class="fas ${config.icon} toast-icon" style="color: ${config.color}"></i>
            <span class="toast-message">${message}</span>
            <button class="toast-close" aria-label="Close toast">&times;</button>
        `;

        // Close button handler
        const closeBtn = toast.querySelector('.toast-close');
        closeBtn.addEventListener('click', () => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(100%)';
            setTimeout(() => toast.remove(), 300);
        });

        container.appendChild(toast);

        // Auto-remove after 4 seconds with fade-out
        setTimeout(() => {
            if (toast.parentElement) {
                toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
                toast.style.opacity = '0';
                toast.style.transform = 'translateX(100%)';
                setTimeout(() => toast.remove(), 300);
            }
        }, 4000);
    },

    /**
     * Open a modal by adding the .active class.
     * @param {string} modalId - The ID of the .modal-overlay element.
     */
    openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('active');
        }
    },

    /**
     * Close a modal by removing the .active class.
     * @param {string} modalId - The ID of the .modal-overlay element.
     */
    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('active');
        }
    },

    /**
     * Close all open modals by removing .active from every .modal-overlay.
     */
    closeAllModals() {
        const modals = document.querySelectorAll('.modal-overlay');
        modals.forEach(modal => modal.classList.remove('active'));
    },

    /**
     * Show a confirmation dialog.
     * @param {string} message - The confirmation message to display.
     * @param {Function} onConfirm - Callback to execute when the user confirms.
     */
    confirm(message, onConfirm) {
        const confirmMessage = document.getElementById('confirmMessage');
        const confirmBtn = document.getElementById('confirmBtn');

        if (confirmMessage) {
            confirmMessage.textContent = message;
        }

        if (confirmBtn) {
            confirmBtn.onclick = () => {
                onConfirm();
                App.closeModal('confirmModal');
            };
        }

        App.openModal('confirmModal');
    },

    /**
     * Render pagination controls into a container.
     * Shows Previous, numbered page buttons (max 5 visible with ellipsis),
     * Next, and a "Page X of Y" info text.
     * 
     * @param {string} containerId - The ID of the container element.
     * @param {number} currentPage - The current active page (1-indexed).
     * @param {number} totalPages - Total number of pages.
     * @param {Function} onPageChange - Callback invoked with the new page number.
     */
    renderPagination(containerId, currentPage, totalPages, onPageChange) {
        const container = document.getElementById(containerId);
        if (!container) return;

        // No pagination needed for 0 or 1 pages
        if (totalPages <= 1) {
            container.innerHTML = '';
            return;
        }

        let html = '<div class="pagination">';

        // Previous button
        html += `<button class="page-btn" ${currentPage === 1 ? 'disabled' : ''} data-page="${currentPage - 1}">`;
        html += '<i class="fas fa-chevron-left"></i>';
        html += '</button>';

        // Calculate visible page range (max 5 pages shown)
        const maxVisible = 5;
        let startPage, endPage;

        if (totalPages <= maxVisible) {
            // Show all pages if total is within max visible
            startPage = 1;
            endPage = totalPages;
        } else {
            // Center the current page within the visible range
            const half = Math.floor(maxVisible / 2);
            startPage = Math.max(1, currentPage - half);
            endPage = Math.min(totalPages, startPage + maxVisible - 1);

            // Adjust if we're near the end
            if (endPage - startPage < maxVisible - 1) {
                startPage = Math.max(1, endPage - maxVisible + 1);
            }
        }

        // Leading ellipsis
        if (startPage > 1) {
            html += `<button class="page-btn" data-page="1">1</button>`;
            if (startPage > 2) {
                html += '<span class="page-info">...</span>';
            }
        }

        // Numbered page buttons
        for (let i = startPage; i <= endPage; i++) {
            const activeClass = i === currentPage ? ' active' : '';
            html += `<button class="page-btn${activeClass}" data-page="${i}">${i}</button>`;
        }

        // Trailing ellipsis
        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                html += '<span class="page-info">...</span>';
            }
            html += `<button class="page-btn" data-page="${totalPages}">${totalPages}</button>`;
        }

        // Next button
        html += `<button class="page-btn" ${currentPage === totalPages ? 'disabled' : ''} data-page="${currentPage + 1}">`;
        html += '<i class="fas fa-chevron-right"></i>';
        html += '</button>';

        // Page info text
        html += `<span class="page-info">Page ${currentPage} of ${totalPages}</span>`;

        html += '</div>';

        container.innerHTML = html;

        // Attach click handlers to all page buttons
        const buttons = container.querySelectorAll('.page-btn:not([disabled])');
        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                const page = parseInt(btn.getAttribute('data-page'), 10);
                if (page >= 1 && page <= totalPages && page !== currentPage) {
                    onPageChange(page);
                }
            });
        });
    }
};

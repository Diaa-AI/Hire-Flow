/**
 * Navigation — Sidebar Navigation Module
 * 
 * Dynamically builds the sidebar navigation based on the current user's role.
 * HR admins see the full menu (Dashboard, Candidates, Jobs, Applications,
 * Brokers, Reports, Profile, Settings). Brokers see a subset (Dashboard,
 * My Candidates, Available Jobs, My Applications, Profile, Settings).
 * 
 * Active state is determined by matching the current page filename to the
 * nav item's data-page attribute.
 * 
 * Dependencies: Auth (from auth.js)
 */
const Navigation = {

    /**
     * Initialize the sidebar navigation.
     * Builds the sidebar HTML into #sidebar, sets the active nav item,
     * and wires up the logout handler.
     */
    init() {
        const user = Auth.getCurrentUser();
        if (!user) return;

        const sidebar = document.getElementById('sidebar');
        if (!sidebar) return;

        // Define menu items per role
        const hrMenuItems = [
            { label: 'Dashboard',    url: 'hr-dashboard.html', icon: 'fa-th-large',  page: 'hr-dashboard' },
            { label: 'Candidates',   url: 'candidates.html',   icon: 'fa-users',     page: 'candidates' },
            { label: 'Jobs',         url: 'jobs.html',         icon: 'fa-briefcase',  page: 'jobs' },
            { label: 'Applications', url: 'applications.html', icon: 'fa-file-alt',   page: 'applications' },
            { label: 'Brokers',      url: 'brokers.html',      icon: 'fa-handshake',  page: 'brokers' },
            { label: 'Reports',      url: 'reports.html',      icon: 'fa-chart-bar',  page: 'reports' }
        ];

        const brokerMenuItems = [
            { label: 'Dashboard',       url: 'broker-dashboard.html', icon: 'fa-th-large',  page: 'broker-dashboard' },
            { label: 'My Candidates',   url: 'candidates.html',       icon: 'fa-users',     page: 'candidates' },
            { label: 'Available Jobs',  url: 'jobs.html',              icon: 'fa-briefcase', page: 'jobs' },
            { label: 'My Applications', url: 'applications.html',      icon: 'fa-file-alt',  page: 'applications' }
        ];

        // Settings section items (shared by both roles)
        const settingsItems = [
            { label: 'Profile',  url: 'profile.html',  icon: 'fa-user-circle', page: 'profile' },
            { label: 'Settings', url: 'settings.html', icon: 'fa-cog',         page: 'settings' }
        ];

        // Select menu based on role
        const mainItems = user.role === 'hr' ? hrMenuItems : brokerMenuItems;

        // Extract current page name from the URL path
        const currentPage = Navigation._getCurrentPageName();

        // Build the sidebar HTML
        let html = '';

        // Sidebar header with logo
        html += '<div class="sidebar-header">';
        html += '    <div class="sidebar-logo"><i class="fas fa-bolt"></i> HireFlow</div>';
        html += '</div>';

        // Navigation section
        html += '<nav class="sidebar-nav">';

        // Main menu section
        html += '    <div class="nav-section-title">MAIN MENU</div>';
        mainItems.forEach(item => {
            const activeClass = item.page === currentPage ? ' active' : '';
            html += `    <a href="${item.url}" class="nav-item${activeClass}" data-page="${item.page}">`;
            html += `        <i class="fas ${item.icon}"></i>`;
            html += `        <span>${item.label}</span>`;
            html += '    </a>';
        });

        // Settings section
        html += '    <div class="nav-section-title">SETTINGS</div>';
        settingsItems.forEach(item => {
            const activeClass = item.page === currentPage ? ' active' : '';
            html += `    <a href="${item.url}" class="nav-item${activeClass}" data-page="${item.page}">`;
            html += `        <i class="fas ${item.icon}"></i>`;
            html += `        <span>${item.label}</span>`;
            html += '    </a>';
        });

        html += '</nav>';

        // Sidebar footer with logout
        html += '<div class="sidebar-footer">';
        html += '    <a href="#" class="nav-item" id="sidebarLogout">';
        html += '        <i class="fas fa-sign-out-alt"></i>';
        html += '        <span>Logout</span>';
        html += '    </a>';
        html += '</div>';

        sidebar.innerHTML = html;

        // Wire up logout handler
        const logoutLink = document.getElementById('sidebarLogout');
        if (logoutLink) {
            logoutLink.addEventListener('click', (e) => {
                e.preventDefault();
                Auth.logout();
            });
        }
    },

    /**
     * Set the active navigation item by page name.
     * Removes .active from all nav items and adds it to the matching one.
     * @param {string} pageName - The data-page value to activate (e.g. 'candidates')
     */
    setActive(pageName) {
        // Remove active class from all nav items
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => item.classList.remove('active'));

        // Add active class to the matching item
        const target = document.querySelector(`.nav-item[data-page="${pageName}"]`);
        if (target) {
            target.classList.add('active');
        }
    },

    /**
     * Extract the current page name from the URL path.
     * Strips the directory and .html extension.
     * e.g. '/pages/candidates.html' → 'candidates'
     * @returns {string} The page name, or empty string if not determinable.
     * @private
     */
    _getCurrentPageName() {
        const path = window.location.pathname;
        const filename = path.split('/').pop(); // e.g. 'candidates.html'

        if (!filename || filename === '' || filename === 'index.html') {
            return '';
        }

        // Remove the .html extension
        return filename.replace('.html', '');
    }
};

/**
 * HireFlow - HR Admin Dashboard Controller
 * 
 * Manages the statistics cards, 4 interactive Chart.js charts,
 * recent applications table, and application detail preview with timeline.
 */

document.addEventListener('DOMContentLoaded', () => {
    // Initialize application and check HR authorization
    const currentUser = App.init();
    if (!currentUser) return;

    if (currentUser.role !== 'hr') {
        window.location.href = 'broker-dashboard.html';
        return;
    }

    Navigation.setActive('hr-dashboard');

    // Chart instances store for cleanup/resize
    const charts = {};

    // Load Dashboard Components
    loadStatistics();
    initializeCharts();
    loadRecentApplications();
    setupGlobalSearch();

    /**
     * Loads aggregated HR metrics and populates the 8 stat cards.
     */
    function loadStatistics() {
        const stats = DataService.getHRStats();

        animateValue('statTotalCandidates', 0, stats.totalCandidates || 0, 500);
        animateValue('statTotalApplications', 0, stats.totalApplications || 0, 500);
        animateValue('statActiveJobs', 0, stats.activeJobs || 0, 500);
        animateValue('statTotalBrokers', 0, stats.totalBrokers || 0, 500);
        animateValue('statAccepted', 0, stats.accepted || 0, 500);
        animateValue('statUnderReview', 0, stats.underReview || 0, 500);
        animateValue('statRejected', 0, stats.rejected || 0, 500);
        animateValue('statHired', 0, stats.hired || 0, 500);
    }

    /**
     * Smooth counter animation for numerical stat cards.
     */
    function animateValue(elementId, start, end, duration) {
        const el = document.getElementById(elementId);
        if (!el) return;
        if (start === end) {
            el.textContent = end;
            return;
        }
        const range = end - start;
        let current = start;
        const increment = end > start ? 1 : -1;
        const stepTime = Math.abs(Math.floor(duration / (range || 1)));
        const timer = setInterval(() => {
            current += increment;
            el.textContent = current;
            if (current === end) {
                clearInterval(timer);
            }
        }, Math.max(stepTime, 20));
    }

    /**
     * Initializes all 4 Chart.js charts with design-system matching colors.
     */
    function initializeCharts() {
        if (typeof Chart === 'undefined') {
            console.warn('Chart.js is not loaded');
            return;
        }

        // Global Chart Defaults
        Chart.defaults.font.family = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
        Chart.defaults.color = '#64748b';
        Chart.defaults.plugins.tooltip.padding = 10;
        Chart.defaults.plugins.tooltip.cornerRadius = 8;

        // 1. Applications by Status (Doughnut Chart)
        initStatusChart();

        // 2. Applications Over Time (Line Chart)
        initOverTimeChart();

        // 3. Applications by Job (Horizontal Bar Chart)
        initByJobChart();

        // 4. Broker Performance (Bar Chart)
        initBrokerPerformanceChart();
    }

    /**
     * 1. Status Breakdown Doughnut Chart
     */
    function initStatusChart() {
        const ctx = document.getElementById('chartStatusBreakdown');
        if (!ctx) return;

        const statusCounts = DataService.getApplicationsByStatus();
        const labels = [];
        const data = [];
        const colors = [
            '#3b82f6', // submitted - blue
            '#f59e0b', // under_review - orange
            '#8b5cf6', // shortlisted - purple
            '#06b6d4', // interview - cyan
            '#22c55e', // accepted - green
            '#ef4444', // rejected - red
            '#d97706', // training - dark orange
            '#15803d', // hired - forest green
            '#94a3b8'  // withdrawn - slate
        ];

        Object.keys(statusCounts).forEach(status => {
            labels.push(Utils.getStatusLabel(status));
            data.push(statusCounts[status]);
        });

        charts.status = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels,
                datasets: [{
                    data,
                    backgroundColor: colors,
                    borderWidth: 2,
                    borderColor: '#ffffff',
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            boxWidth: 12,
                            padding: 10,
                            font: { size: 11 }
                        }
                    }
                },
                cutout: '68%'
            }
        });
    }

    /**
     * 2. Applications Over Time Line Chart
     */
    function initOverTimeChart() {
        const ctx = document.getElementById('chartApplicationsOverTime');
        if (!ctx) return;

        const timeData = DataService.getApplicationsOverTime();
        const labels = timeData.map(d => {
            const [y, m] = d.month.split('-');
            const date = new Date(y, parseInt(m, 10) - 1, 1);
            return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        });
        const counts = timeData.map(d => d.count);

        charts.overTime = new Chart(ctx, {
            type: 'line',
            data: {
                labels,
                datasets: [{
                    label: 'Applications Received',
                    data: counts,
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.08)',
                    borderWidth: 2.5,
                    fill: true,
                    tension: 0.35,
                    pointBackgroundColor: '#3b82f6',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { stepSize: 2 },
                        grid: { color: '#f1f5f9' }
                    },
                    x: {
                        grid: { display: false }
                    }
                },
                plugins: {
                    legend: { display: false }
                }
            }
        });
    }

    /**
     * 3. Applications by Job Bar Chart
     */
    function initByJobChart() {
        const ctx = document.getElementById('chartApplicationsByJob');
        if (!ctx) return;

        const jobCounts = DataService.getApplicationsByJob();
        // Sort and take top 6 to prevent overcrowding
        const entries = Object.entries(jobCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6);

        const labels = entries.map(e => e[0].length > 20 ? e[0].substring(0, 18) + '...' : e[0]);
        const data = entries.map(e => e[1]);

        charts.byJob = new Chart(ctx, {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: 'Applications',
                    data,
                    backgroundColor: '#8b5cf6',
                    borderRadius: 6,
                    maxBarThickness: 28
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { stepSize: 2 },
                        grid: { color: '#f1f5f9' }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { font: { size: 10 } }
                    }
                },
                plugins: {
                    legend: { display: false }
                }
            }
        });
    }

    /**
     * 4. Broker Performance Stacked / Grouped Bar Chart
     */
    function initBrokerPerformanceChart() {
        const ctx = document.getElementById('chartBrokerPerformance');
        if (!ctx) return;

        const brokers = DataService.getBrokerPerformance().slice(0, 5); // Top 5
        const labels = brokers.map(b => b.name.split(' ')[0] + ` (${b.company.split(' ')[0]})`);
        const totalSubmissions = brokers.map(b => b.total);
        const acceptedCandidates = brokers.map(b => b.accepted);
        const hiredCandidates = brokers.map(b => b.hired);

        charts.brokerPerf = new Chart(ctx, {
            type: 'bar',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Submitted',
                        data: totalSubmissions,
                        backgroundColor: '#3b82f6',
                        borderRadius: 4,
                        maxBarThickness: 16
                    },
                    {
                        label: 'Accepted',
                        data: acceptedCandidates,
                        backgroundColor: '#22c55e',
                        borderRadius: 4,
                        maxBarThickness: 16
                    },
                    {
                        label: 'Hired',
                        data: hiredCandidates,
                        backgroundColor: '#15803d',
                        borderRadius: 4,
                        maxBarThickness: 16
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { stepSize: 2 },
                        grid: { color: '#f1f5f9' }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { font: { size: 10 } }
                    }
                },
                plugins: {
                    legend: {
                        position: 'top',
                        labels: { boxWidth: 12, padding: 12, font: { size: 11 } }
                    }
                }
            }
        });
    }

    /**
     * Loads the 8 most recent applications into the dashboard table.
     */
    function loadRecentApplications() {
        const tbody = document.getElementById('recentApplicationsBody');
        if (!tbody) return;

        const allApps = DataService.getApplications();
        // Sort descending by appliedDate / lastUpdated
        allApps.sort((a, b) => new Date(b.appliedDate || 0) - new Date(a.appliedDate || 0));
        const recent = allApps.slice(0, 8);

        if (recent.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-state">
                        <i class="fas fa-folder-open"></i>
                        <p>No recent applications found</p>
                    </td>
                </tr>
            `;
            return;
        }

        const candidatesMap = {};
        getData('candidates').forEach(c => { candidatesMap[c.id] = c; });

        const jobsMap = {};
        getData('jobs').forEach(j => { jobsMap[j.id] = j; });

        const brokersMap = {};
        getData('brokers').forEach(b => { brokersMap[b.id] = b; });

        tbody.innerHTML = recent.map(app => {
            const candidate = candidatesMap[app.candidateId] || { fullName: 'Unknown', email: '' };
            const job = jobsMap[app.jobId] || { title: 'Unknown Job', department: '' };
            const broker = brokersMap[app.brokerId] || { name: 'Direct', company: '' };

            return `
                <tr>
                    <td>
                        <div class="candidate-info">
                            <div class="user-avatar" style="width: 32px; height: 32px; font-size: 0.75rem; background: #e0e7ff; color: #4338ca;">
                                ${Utils.getInitials(candidate.fullName)}
                            </div>
                            <div class="candidate-details">
                                <span class="candidate-name" style="font-weight: 600;">${Utils.escapeHtml(candidate.fullName)}</span>
                                <span class="candidate-email" style="font-size: 0.75rem; color: var(--text-muted);">${Utils.escapeHtml(candidate.email)}</span>
                            </div>
                        </div>
                    </td>
                    <td>
                        <div style="font-weight: 500;">${Utils.escapeHtml(job.title)}</div>
                        <div style="font-size: 0.75rem; color: var(--text-muted);">${Utils.escapeHtml(job.department || '')}</div>
                    </td>
                    <td>
                        <div style="font-weight: 500;">${Utils.escapeHtml(broker.company || broker.name)}</div>
                        <div style="font-size: 0.75rem; color: var(--text-muted);">${Utils.escapeHtml(broker.name)}</div>
                    </td>
                    <td>${Utils.formatDate(app.appliedDate)}</td>
                    <td>${Utils.getStatusBadge(app.status)}</td>
                    <td style="text-align: right;">
                        <button class="btn btn-secondary btn-sm btn-icon" title="View Application Details" onclick="viewApplicationDetail('${app.id}')">
                            <i class="fas fa-eye"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    /**
     * Global search handler in top navigation bar.
     */
    function setupGlobalSearch() {
        const searchInput = document.getElementById('globalSearchInput');
        if (!searchInput) return;

        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const query = searchInput.value.trim();
                if (query) {
                    window.location.href = `candidates.html?search=${encodeURIComponent(query)}`;
                }
            }
        });
    }

    /**
     * Opens modal displaying full application details, candidate information,
     * status update dropdown, and vertical audit timeline.
     */
    window.viewApplicationDetail = function(applicationId) {
        const app = DataService.getApplicationById(applicationId);
        if (!app) {
            App.showToast('Application not found', 'error');
            return;
        }

        const candidate = DataService.getCandidateById(app.candidateId) || {};
        const job = DataService.getJobById(app.jobId) || {};
        const broker = DataService.getBrokerById(app.brokerId) || {};

        const content = document.getElementById('appModalContent');
        const saveBtn = document.getElementById('saveStatusChangeBtn');

        const timelineHtml = (app.statusHistory || []).map(step => {
            let dotClass = 'muted';
            if (step.status === 'hired' || step.status === 'accepted') dotClass = 'success';
            else if (step.status === 'rejected') dotClass = 'danger';
            else if (step.status === 'under_review' || step.status === 'training') dotClass = 'warning';

            return `
                <div class="timeline-item">
                    <div class="timeline-dot ${dotClass}"></div>
                    <div class="timeline-content">
                        <div class="timeline-date">${Utils.formatDate(step.date)}</div>
                        <div class="timeline-status">${Utils.getStatusLabel(step.status)}</div>
                        ${step.note ? `<div class="timeline-note">${Utils.escapeHtml(step.note)}</div>` : ''}
                    </div>
                </div>
            `;
        }).join('');

        content.innerHTML = `
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px;">
                <div class="card" style="padding: 16px; box-shadow: none; border: 1px solid var(--border); background: #f8fafc;">
                    <h4 style="font-size: 0.875rem; text-transform: uppercase; letter-spacing: 0.5px; color: var(--text-muted); margin-bottom: 12px;">Candidate Information</h4>
                    <div style="font-size: 1.125rem; font-weight: 700; color: var(--text);">${Utils.escapeHtml(candidate.fullName || 'N/A')}</div>
                    <div style="font-size: 0.8125rem; color: var(--text-secondary); margin-top: 4px;"><i class="fas fa-envelope" style="width: 16px;"></i> ${Utils.escapeHtml(candidate.email || 'N/A')}</div>
                    <div style="font-size: 0.8125rem; color: var(--text-secondary); margin-top: 4px;"><i class="fas fa-phone" style="width: 16px;"></i> ${Utils.escapeHtml(candidate.phone || 'N/A')}</div>
                    <div style="font-size: 0.8125rem; color: var(--text-secondary); margin-top: 4px;"><i class="fas fa-briefcase" style="width: 16px;"></i> ${candidate.experience || 0} years experience</div>
                    <div style="font-size: 0.8125rem; color: var(--text-secondary); margin-top: 4px;"><i class="fas fa-graduation-cap" style="width: 16px;"></i> ${Utils.escapeHtml(candidate.education || 'N/A')}</div>
                </div>

                <div class="card" style="padding: 16px; box-shadow: none; border: 1px solid var(--border); background: #f8fafc;">
                    <h4 style="font-size: 0.875rem; text-transform: uppercase; letter-spacing: 0.5px; color: var(--text-muted); margin-bottom: 12px;">Position & Broker</h4>
                    <div style="font-size: 1.125rem; font-weight: 700; color: var(--text);">${Utils.escapeHtml(job.title || 'N/A')}</div>
                    <div style="font-size: 0.8125rem; color: var(--text-secondary); margin-top: 4px;"><i class="fas fa-building" style="width: 16px;"></i> Department: ${Utils.escapeHtml(job.department || 'N/A')}</div>
                    <div style="font-size: 0.8125rem; color: var(--text-secondary); margin-top: 4px;"><i class="fas fa-map-marker-alt" style="width: 16px;"></i> ${Utils.escapeHtml(job.location || 'N/A')}</div>
                    <div style="font-size: 0.8125rem; color: var(--text-secondary); margin-top: 4px;"><i class="fas fa-handshake" style="width: 16px;"></i> Broker: ${Utils.escapeHtml(broker.company || broker.name || 'Direct')}</div>
                    <div style="font-size: 0.8125rem; color: var(--text-secondary); margin-top: 4px;"><i class="fas fa-calendar" style="width: 16px;"></i> Applied on ${Utils.formatDate(app.appliedDate)}</div>
                </div>
            </div>

            <!-- Quick Status Change Section (HR only) -->
            <div style="background: white; border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 16px; margin-bottom: 24px;">
                <h4 style="font-size: 0.875rem; font-weight: 600; margin-bottom: 12px;">Update Status</h4>
                <div class="form-row">
                    <div class="form-group" style="margin-bottom: 0;">
                        <label class="form-label">New Status</label>
                        <select class="form-control form-select" id="quickNewStatus">
                            <option value="submitted" ${app.status === 'submitted' ? 'selected' : ''}>Submitted</option>
                            <option value="under_review" ${app.status === 'under_review' ? 'selected' : ''}>Under Review</option>
                            <option value="shortlisted" ${app.status === 'shortlisted' ? 'selected' : ''}>Shortlisted</option>
                            <option value="interview" ${app.status === 'interview' ? 'selected' : ''}>Interview Scheduled</option>
                            <option value="accepted" ${app.status === 'accepted' ? 'selected' : ''}>Accepted</option>
                            <option value="training" ${app.status === 'training' ? 'selected' : ''}>Training</option>
                            <option value="hired" ${app.status === 'hired' ? 'selected' : ''}>Hired</option>
                            <option value="rejected" ${app.status === 'rejected' ? 'selected' : ''}>Rejected</option>
                            <option value="withdrawn" ${app.status === 'withdrawn' ? 'selected' : ''}>Withdrawn</option>
                        </select>
                    </div>
                    <div class="form-group" style="margin-bottom: 0;">
                        <label class="form-label">Status Change Note (Optional)</label>
                        <input type="text" class="form-control" id="quickStatusNote" placeholder="e.g. Cleared technical interview round">
                    </div>
                </div>
            </div>

            <div>
                <h4 style="font-size: 0.875rem; font-weight: 600; margin-bottom: 16px;">Status Progression Timeline</h4>
                <div class="timeline">
                    ${timelineHtml || '<p class="text-muted">No timeline events recorded.</p>'}
                </div>
            </div>
        `;

        saveBtn.style.display = 'inline-flex';
        saveBtn.onclick = () => {
            const newStatus = document.getElementById('quickNewStatus').value;
            const note = document.getElementById('quickStatusNote').value.trim();

            if (newStatus === app.status) {
                App.showToast('Status is already set to ' + Utils.getStatusLabel(newStatus), 'info');
                return;
            }

            const updated = DataService.updateApplicationStatus(app.id, newStatus, note || `Status changed to ${Utils.getStatusLabel(newStatus)}`);
            if (updated) {
                App.showToast(`Application status updated to ${Utils.getStatusLabel(newStatus)}`, 'success');
                App.closeModal('appDetailModal');
                // Refresh dashboard components
                loadStatistics();
                loadRecentApplications();
                if (charts.status) {
                    charts.status.destroy();
                    initStatusChart();
                }
            } else {
                App.showToast('Failed to update status', 'error');
            }
        };

        App.openModal('appDetailModal');
    };
});

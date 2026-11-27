/**
 * HireFlow - Broker Partner Dashboard Controller
 * 
 * Filters all metrics, applications, and candidates strictly to the logged-in broker.
 * Manages performance stats, status chart, recent submissions table, and candidate job submission.
 */

document.addEventListener('DOMContentLoaded', () => {
    const currentUser = App.init();
    if (!currentUser) return;

    if (currentUser.role !== 'broker') {
        window.location.href = 'hr-dashboard.html';
        return;
    }

    const broker = DataService.getBrokerForUser(currentUser.id);
    if (!broker) {
        App.showToast('Broker account details could not be found.', 'error');
        return;
    }

    const brokerId = broker.id;
    Navigation.setActive('broker-dashboard');

    // Update subtitle with company name
    const subTitle = document.getElementById('brokerWelcomeSubtitle');
    if (subTitle && broker.company) {
        subTitle.textContent = `Welcome back! Monitoring pipeline for ${broker.company}.`;
    }

    let statusChart = null;

    // Load components
    loadBrokerStats();
    loadBrokerRecentApplications();
    loadOpenJobs();
    setupBrokerSearch();

    /**
     * Loads stats for this broker and updates stat cards and performance scorecard.
     */
    function loadBrokerStats() {
        const stats = DataService.getBrokerStats(brokerId);

        animateValue('statBrokerCandidates', 0, stats.totalCandidates || 0, 400);
        animateValue('statBrokerApplications', 0, stats.totalApplications || 0, 400);
        animateValue('statBrokerPending', 0, stats.pending || 0, 400);
        animateValue('statBrokerAccepted', 0, stats.accepted || 0, 400);
        animateValue('statBrokerRejected', 0, stats.rejected || 0, 400);
        animateValue('statBrokerTraining', 0, stats.training || 0, 400);
        animateValue('statBrokerHired', 0, stats.hired || 0, 400);

        // Performance Scorecard calculations
        const total = stats.totalApplications || 0;
        const accepted = stats.accepted || 0;
        const hired = stats.hired || 0;

        const acceptanceRate = total > 0 ? Math.round((accepted / total) * 100) : 0;
        const placementRate = total > 0 ? Math.round((hired / total) * 100) : 0;

        const accRateEl = document.getElementById('brokerAcceptanceRate');
        if (accRateEl) accRateEl.textContent = `${acceptanceRate}%`;

        const placeRateEl = document.getElementById('brokerPlacementRate');
        if (placeRateEl) placeRateEl.textContent = `${placementRate}%`;

        const pipelineLabel = document.getElementById('pipelineProgressLabel');
        if (pipelineLabel) pipelineLabel.textContent = `${hired} of ${total} Placed`;

        const progressBar = document.getElementById('pipelineProgressBar');
        if (progressBar) progressBar.style.width = `${placementRate}%`;

        // Render broker's status chart
        renderBrokerStatusChart();
    }

    /**
     * Animated number counter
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
     * Renders doughnut chart of broker's applications by status.
     */
    function renderBrokerStatusChart() {
        const ctx = document.getElementById('chartBrokerStatus');
        if (!ctx || typeof Chart === 'undefined') return;

        const apps = DataService.getApplications({ brokerId });
        const counts = {};
        apps.forEach(a => {
            counts[a.status] = (counts[a.status] || 0) + 1;
        });

        const labels = Object.keys(counts).map(s => Utils.getStatusLabel(s));
        const data = Object.values(counts);

        const colors = [
            '#3b82f6', '#f59e0b', '#8b5cf6', '#06b6d4',
            '#22c55e', '#ef4444', '#d97706', '#15803d', '#94a3b8'
        ];

        if (statusChart) {
            statusChart.destroy();
        }

        if (apps.length === 0) {
            ctx.parentElement.innerHTML = `
                <div class="empty-state" style="padding: 40px 10px;">
                    <i class="fas fa-chart-pie"></i>
                    <p>No applications submitted yet</p>
                </div>
            `;
            return;
        }

        statusChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels,
                datasets: [{
                    data,
                    backgroundColor: colors.slice(0, labels.length),
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: { boxWidth: 12, padding: 10, font: { size: 11 } }
                    }
                },
                cutout: '65%'
            }
        });
    }

    /**
     * Loads recent applications for this broker only.
     */
    function loadBrokerRecentApplications() {
        const tbody = document.getElementById('brokerRecentAppsBody');
        if (!tbody) return;

        const apps = DataService.getApplications({ brokerId });
        apps.sort((a, b) => new Date(b.appliedDate || 0) - new Date(a.appliedDate || 0));
        const recent = apps.slice(0, 6);

        if (recent.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="empty-state">
                        <i class="fas fa-inbox"></i>
                        <p>No submissions found. Browse open jobs to submit a candidate.</p>
                    </td>
                </tr>
            `;
            return;
        }

        const candidatesMap = {};
        DataService.getCandidates({ brokerId }).forEach(c => { candidatesMap[c.id] = c; });

        const jobsMap = {};
        DataService.getJobs().forEach(j => { jobsMap[j.id] = j; });

        tbody.innerHTML = recent.map(app => {
            const candidate = candidatesMap[app.candidateId] || { fullName: 'Candidate ' + app.candidateId, email: '' };
            const job = jobsMap[app.jobId] || { title: 'Job ' + app.jobId };

            return `
                <tr>
                    <td>
                        <div class="candidate-info">
                            <div class="user-avatar" style="width: 32px; height: 32px; font-size: 0.75rem; background: #dbeafe; color: #1d4ed8;">
                                ${Utils.getInitials(candidate.fullName)}
                            </div>
                            <div class="candidate-details">
                                <span class="candidate-name" style="font-weight: 600;">${Utils.escapeHtml(candidate.fullName)}</span>
                                <span class="candidate-email" style="font-size: 0.75rem; color: var(--text-muted);">${Utils.escapeHtml(candidate.email)}</span>
                            </div>
                        </div>
                    </td>
                    <td>
                        <span style="font-weight: 500;">${Utils.escapeHtml(job.title)}</span>
                    </td>
                    <td>${Utils.formatDate(app.appliedDate)}</td>
                    <td>${Utils.getStatusBadge(app.status)}</td>
                    <td style="text-align: right;">
                        <button class="btn btn-secondary btn-sm btn-icon" title="View Application Progress" onclick="viewBrokerAppDetail('${app.id}')">
                            <i class="fas fa-eye"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    /**
     * Loads available open jobs to browse and submit candidates for.
     */
    function loadOpenJobs() {
        const container = document.getElementById('brokerOpenJobsList');
        if (!container) return;

        const openJobs = DataService.getJobs({ status: 'open' }).slice(0, 4);

        if (openJobs.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-briefcase"></i>
                    <p>No open positions currently available.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = openJobs.map(job => `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px; border: 1px solid var(--border); border-radius: var(--radius-sm); margin-bottom: 12px; background: #ffffff;">
                <div style="flex: 1; padding-right: 12px;">
                    <div style="font-weight: 600; font-size: 0.9375rem; color: var(--text);">${Utils.escapeHtml(job.title)}</div>
                    <div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 3px;">
                        <span><i class="fas fa-building" style="margin-right: 4px;"></i>${Utils.escapeHtml(job.department || 'General')}</span>
                        <span style="margin: 0 6px;">•</span>
                        <span><i class="fas fa-map-marker-alt" style="margin-right: 4px;"></i>${Utils.escapeHtml(job.location || 'Remote')}</span>
                        <span style="margin: 0 6px;">•</span>
                        <span style="font-weight: 600; color: var(--primary);">${Utils.formatCurrency(job.salaryMin)} - ${Utils.formatCurrency(job.salaryMax)}</span>
                    </div>
                </div>
                <button class="btn btn-primary btn-sm" onclick="openSubmitCandidateModal('${job.id}')" title="Submit Candidate">
                    <i class="fas fa-paper-plane"></i> Submit
                </button>
            </div>
        `).join('');
    }

    /**
     * View detailed application progression timeline (Broker read-only)
     */
    window.viewBrokerAppDetail = function(appId) {
        const app = DataService.getApplicationById(appId);
        if (!app) return;

        const candidate = DataService.getCandidateById(app.candidateId) || {};
        const job = DataService.getJobById(app.jobId) || {};

        const content = document.getElementById('appModalContent');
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
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px;">
                <div style="background: #f8fafc; border: 1px solid var(--border); padding: 14px; border-radius: var(--radius-sm);">
                    <div style="font-size: 0.75rem; text-transform: uppercase; color: var(--text-muted); font-weight: 600;">Candidate</div>
                    <div style="font-weight: 700; font-size: 1.0625rem; margin-top: 4px;">${Utils.escapeHtml(candidate.fullName || 'N/A')}</div>
                    <div style="font-size: 0.8125rem; color: var(--text-secondary); margin-top: 2px;">${Utils.escapeHtml(candidate.email || 'N/A')}</div>
                    <div style="font-size: 0.8125rem; color: var(--text-secondary); margin-top: 2px;">${candidate.experience || 0} years exp • ${Utils.escapeHtml(candidate.education || 'N/A')}</div>
                </div>

                <div style="background: #f8fafc; border: 1px solid var(--border); padding: 14px; border-radius: var(--radius-sm);">
                    <div style="font-size: 0.75rem; text-transform: uppercase; color: var(--text-muted); font-weight: 600;">Position Applied</div>
                    <div style="font-weight: 700; font-size: 1.0625rem; margin-top: 4px;">${Utils.escapeHtml(job.title || 'N/A')}</div>
                    <div style="font-size: 0.8125rem; color: var(--text-secondary); margin-top: 2px;">${Utils.escapeHtml(job.department || 'N/A')} • ${Utils.escapeHtml(job.location || 'N/A')}</div>
                    <div style="font-size: 0.8125rem; margin-top: 6px;">Current Status: ${Utils.getStatusBadge(app.status)}</div>
                </div>
            </div>

            <div>
                <h4 style="font-size: 0.875rem; font-weight: 600; margin-bottom: 16px;">Application Audit Timeline</h4>
                <div class="timeline">
                    ${timelineHtml || '<p class="text-muted">No status events found.</p>'}
                </div>
            </div>
        `;

        App.openModal('appDetailModal');
    };

    /**
     * Opens modal for submitting a candidate to a specific job.
     */
    window.openSubmitCandidateModal = function(jobId) {
        const job = DataService.getJobById(jobId);
        if (!job) return;

        document.getElementById('submitModalJobId').value = jobId;
        document.getElementById('submitModalJobTitle').textContent = job.title;
        document.getElementById('submitModalJobMeta').textContent = `${job.department || 'General'} • ${job.location || 'Remote'} • ${Utils.formatCurrency(job.salaryMin)} - ${Utils.formatCurrency(job.salaryMax)}`;

        // Populate candidates dropdown
        const candidateSelect = document.getElementById('submitModalCandidateSelect');
        const myCandidates = DataService.getCandidates({ brokerId });

        if (myCandidates.length === 0) {
            candidateSelect.innerHTML = `<option value="">No candidates registered yet</option>`;
        } else {
            candidateSelect.innerHTML = `<option value="">-- Choose Candidate (${myCandidates.length} available) --</option>` +
                myCandidates.map(c => `
                    <option value="${c.id}">${Utils.escapeHtml(c.fullName)} (${c.experience}y exp, ${Utils.escapeHtml(c.education)})</option>
                `).join('');
        }

        document.getElementById('submitModalNotes').value = '';
        App.openModal('submitCandidateModal');
    };

    /**
     * Submit candidate button click handler
     */
    const confirmBtn = document.getElementById('confirmCandidateSubmitBtn');
    if (confirmBtn) {
        confirmBtn.onclick = () => {
            const jobId = document.getElementById('submitModalJobId').value;
            const candidateId = document.getElementById('submitModalCandidateSelect').value;
            const notes = document.getElementById('submitModalNotes').value.trim();

            if (!candidateId) {
                App.showToast('Please select a candidate to submit', 'warning');
                return;
            }

            // Check if candidate already has an active application for this job
            const existingApps = DataService.getApplications({ candidateId, jobId });
            if (existingApps.length > 0) {
                App.showToast('This candidate has already been submitted for this job vacancy!', 'error');
                return;
            }

            const newApp = DataService.addApplication({
                candidateId,
                jobId,
                brokerId,
                notes: notes || undefined
            });

            if (newApp) {
                App.showToast('Candidate successfully submitted to HR!', 'success');
                App.closeModal('submitCandidateModal');
                // Refresh dashboard components
                loadBrokerStats();
                loadBrokerRecentApplications();
            } else {
                App.showToast('Failed to submit application. Please try again.', 'error');
            }
        };
    }

    /**
     * Setup search input
     */
    function setupBrokerSearch() {
        const input = document.getElementById('brokerSearchInput');
        if (!input) return;

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const query = input.value.trim();
                if (query) {
                    window.location.href = `candidates.html?search=${encodeURIComponent(query)}`;
                }
            }
        });
    }
});

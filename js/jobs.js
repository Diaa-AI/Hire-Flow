/**
 * HireFlow - Jobs Management Controller
 * 
 * Supports Grid/Table view toggling, HR job posting CRUD, open/closed toggles,
 * viewing all applicants for a position, and broker candidate job submissions.
 */

document.addEventListener('DOMContentLoaded', () => {
    const currentUser = App.init();
    if (!currentUser) return;

    const isBroker = currentUser.role === 'broker';
    let currentBrokerId = null;

    if (isBroker) {
        const broker = DataService.getBrokerForUser(currentUser.id);
        if (broker) currentBrokerId = broker.id;
    }

    Navigation.setActive('jobs');

    // View State
    let currentView = 'grid'; // 'grid' or 'table'
    let searchQuery = '';
    let selectedDepartment = '';
    let selectedStatus = isBroker ? 'open' : '';

    setupRoleUI();
    setupFilters();
    setupViewToggles();
    setupJobForm();
    setupSubmitCandidateForm();

    renderJobs();

    /**
     * Tailor UI according to role (HR vs Broker)
     */
    function setupRoleUI() {
        if (isBroker) {
            const title = document.getElementById('jobsPageTitle');
            if (title) title.textContent = 'Available Job Vacancies';

            const subtitle = document.getElementById('jobsPageSubtitle');
            if (subtitle) subtitle.textContent = 'Browse open requisitions and submit your qualified candidates.';

            const addBtn = document.getElementById('openAddJobBtn');
            if (addBtn) addBtn.style.display = 'none';

            // By default filter to open positions for brokers
            const statusFilter = document.getElementById('filterStatus');
            if (statusFilter) statusFilter.value = 'open';
        }
    }

    /**
     * View Switcher (Grid vs Table)
     */
    function setupViewToggles() {
        const cardsBtn = document.getElementById('viewCardsBtn');
        const tableBtn = document.getElementById('viewTableBtn');
        const gridContainer = document.getElementById('jobsGridContainer');
        const tableContainer = document.getElementById('jobsTableContainer');

        if (cardsBtn && tableBtn) {
            cardsBtn.addEventListener('click', () => {
                currentView = 'grid';
                cardsBtn.classList.add('active');
                tableBtn.classList.remove('active');
                if (gridContainer) gridContainer.style.display = 'grid';
                if (tableContainer) tableContainer.style.display = 'none';
                renderJobs();
            });

            tableBtn.addEventListener('click', () => {
                currentView = 'table';
                tableBtn.classList.add('active');
                cardsBtn.classList.remove('active');
                if (gridContainer) gridContainer.style.display = 'none';
                if (tableContainer) tableContainer.style.display = 'block';
                renderJobs();
            });
        }
    }

    /**
     * Filter & Search Setup
     */
    function setupFilters() {
        const searchInput = document.getElementById('jobSearch');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce(() => {
                searchQuery = searchInput.value.trim();
                renderJobs();
            }, 300));
        }

        const topSearch = document.getElementById('topSearchInput');
        if (topSearch) {
            topSearch.addEventListener('input', Utils.debounce(() => {
                searchQuery = topSearch.value.trim();
                if (searchInput) searchInput.value = searchQuery;
                renderJobs();
            }, 300));
        }

        const deptSelect = document.getElementById('filterDepartment');
        if (deptSelect) {
            deptSelect.addEventListener('change', () => {
                selectedDepartment = deptSelect.value;
                renderJobs();
            });
        }

        const statusSelect = document.getElementById('filterStatus');
        if (statusSelect) {
            statusSelect.addEventListener('change', () => {
                selectedStatus = statusSelect.value;
                renderJobs();
            });
        }
    }

    /**
     * Core Render Function
     */
    function renderJobs() {
        let jobs = DataService.getJobs({
            department: selectedDepartment || undefined,
            status: selectedStatus || undefined,
            search: searchQuery || undefined
        });

        // Compute application counts for each job
        const allApps = DataService.getApplications();
        const appCounts = {};
        allApps.forEach(a => {
            appCounts[a.jobId] = (appCounts[a.jobId] || 0) + 1;
        });

        if (currentView === 'grid') {
            renderGridView(jobs, appCounts);
        } else {
            renderTableView(jobs, appCounts);
        }
    }

    /**
     * Render Card Grid View
     */
    function renderGridView(jobs, appCounts) {
        const container = document.getElementById('jobsGridContainer');
        if (!container) return;

        if (jobs.length === 0) {
            container.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1;">
                    <i class="fas fa-briefcase"></i>
                    <p>No job requisitions found matching your criteria.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = jobs.map(job => {
            const count = appCounts[job.id] || 0;
            const isOpen = job.status === 'open';

            return `
                <div class="job-card" style="position: relative; display: flex; flex-direction: column; justify-content: space-between;">
                    <div>
                        <div class="job-card-header flex-between">
                            <span class="badge ${isOpen ? 'badge-open' : 'badge-closed'}">
                                <i class="fas ${isOpen ? 'fa-check-circle' : 'fa-lock'}" style="margin-right: 4px;"></i>
                                ${isOpen ? 'Open Requisition' : 'Closed'}
                            </span>
                            <span style="font-size: 0.75rem; color: var(--text-muted); font-weight: 600;">${Utils.escapeHtml(job.id)}</span>
                        </div>

                        <div class="job-card-body" style="padding: 16px 20px;">
                            <h3 style="font-size: 1.125rem; font-weight: 700; margin-bottom: 8px; color: var(--text);">
                                ${Utils.escapeHtml(job.title)}
                            </h3>

                            <div class="job-meta" style="display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 14px; font-size: 0.8125rem; color: var(--text-secondary);">
                                <span><i class="fas fa-building" style="color: var(--primary); margin-right: 4px;"></i> ${Utils.escapeHtml(job.department)}</span>
                                <span><i class="fas fa-map-marker-alt" style="color: var(--danger); margin-right: 4px;"></i> ${Utils.escapeHtml(job.location)}</span>
                                <span><i class="fas fa-clock" style="color: var(--warning); margin-right: 4px;"></i> ${job.type}</span>
                            </div>

                            <p style="font-size: 0.8125rem; color: var(--text-secondary); line-height: 1.5; margin-bottom: 16px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
                                ${Utils.escapeHtml(job.description)}
                            </p>

                            <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 10px 14px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
                                <div>
                                    <div style="font-size: 0.6875rem; color: var(--text-muted); text-transform: uppercase; font-weight: 600;">Compensation</div>
                                    <div style="font-weight: 700; color: var(--text); font-size: 0.875rem;">
                                        ${Utils.formatCurrency(job.salaryMin)} - ${Utils.formatCurrency(job.salaryMax)}
                                    </div>
                                </div>
                                <div style="text-align: right;">
                                    <div style="font-size: 0.6875rem; color: var(--text-muted); text-transform: uppercase; font-weight: 600;">Vacancies / Apps</div>
                                    <div style="font-weight: 600; font-size: 0.875rem; color: var(--primary);">
                                        ${job.vacancies} open / ${count} applied
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="job-card-footer" style="padding: 14px 20px; border-top: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; background: #fafbfc;">
                        <button class="btn btn-secondary btn-sm" onclick="viewJobDetail('${job.id}')">
                            <i class="fas fa-eye"></i> Details
                        </button>

                        <div class="page-actions" style="gap: 8px;">
                            ${isBroker ? `
                                <button class="btn btn-primary btn-sm" ${!isOpen ? 'disabled title="Closed jobs cannot receive applications"' : ''} onclick="openSubmitModalForJob('${job.id}')">
                                    <i class="fas fa-paper-plane"></i> Submit Candidate
                                </button>
                            ` : `
                                <button class="btn btn-secondary btn-icon" title="${isOpen ? 'Close Requisition' : 'Reopen Requisition'}" onclick="toggleJobStatus('${job.id}')">
                                    <i class="fas ${isOpen ? 'fa-lock' : 'fa-lock-open'}" style="color: ${isOpen ? 'var(--warning)' : 'var(--success)'};"></i>
                                </button>
                                <button class="btn btn-secondary btn-icon" title="Edit Requisition" onclick="openEditJobModal('${job.id}')">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button class="btn btn-secondary btn-icon" style="color: var(--danger);" title="Delete Requisition" onclick="deleteJob('${job.id}')">
                                    <i class="fas fa-trash"></i>
                                </button>
                            `}
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    /**
     * Render Table List View
     */
    function renderTableView(jobs, appCounts) {
        const tbody = document.getElementById('jobsTableBody');
        if (!tbody) return;

        if (jobs.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" class="empty-state">
                        <i class="fas fa-briefcase"></i>
                        <p>No job requisitions found</p>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = jobs.map(job => {
            const count = appCounts[job.id] || 0;
            const isOpen = job.status === 'open';

            return `
                <tr>
                    <td><strong style="color: var(--primary); font-size: 0.8125rem;">${Utils.escapeHtml(job.id)}</strong></td>
                    <td>
                        <div style="font-weight: 600; color: var(--text);">${Utils.escapeHtml(job.title)}</div>
                        <div style="font-size: 0.75rem; color: var(--text-muted);">${Utils.escapeHtml(job.department)}</div>
                    </td>
                    <td>
                        <div style="font-size: 0.8125rem;">${Utils.escapeHtml(job.location)}</div>
                        <div style="font-size: 0.75rem; color: var(--text-secondary); text-transform: capitalize;">${job.type}</div>
                    </td>
                    <td style="font-weight: 600; font-size: 0.8125rem;">
                        ${Utils.formatCurrency(job.salaryMin)} - ${Utils.formatCurrency(job.salaryMax)}
                    </td>
                    <td style="text-align: center;">${job.vacancies}</td>
                    <td style="text-align: center;">
                        <span class="badge" style="background: #e0e7ff; color: #4338ca; font-weight: 600;">${count}</span>
                    </td>
                    <td>
                        <span class="badge ${isOpen ? 'badge-open' : 'badge-closed'}">
                            ${isOpen ? 'Open' : 'Closed'}
                        </span>
                    </td>
                    <td style="text-align: right;">
                        <div class="table-actions" style="justify-content: flex-end;">
                            <button class="btn btn-secondary btn-icon" title="View Details & Applicants" onclick="viewJobDetail('${job.id}')">
                                <i class="fas fa-eye"></i>
                            </button>
                            ${isBroker ? `
                                <button class="btn btn-primary btn-sm" ${!isOpen ? 'disabled title="Closed jobs cannot receive applications"' : ''} onclick="openSubmitModalForJob('${job.id}')">
                                    <i class="fas fa-paper-plane"></i>
                                </button>
                            ` : `
                                <button class="btn btn-secondary btn-icon" title="${isOpen ? 'Close Requisition' : 'Reopen Requisition'}" onclick="toggleJobStatus('${job.id}')">
                                    <i class="fas ${isOpen ? 'fa-lock' : 'fa-lock-open'}" style="color: ${isOpen ? 'var(--warning)' : 'var(--success)'};"></i>
                                </button>
                                <button class="btn btn-secondary btn-icon" title="Edit Requisition" onclick="openEditJobModal('${job.id}')">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button class="btn btn-secondary btn-icon" style="color: var(--danger);" title="Delete" onclick="deleteJob('${job.id}')">
                                    <i class="fas fa-trash"></i>
                                </button>
                            `}
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    /**
     * View Requisition Details and Applicants (HR & Broker view)
     */
    window.viewJobDetail = function(jobId) {
        const job = DataService.getJobById(jobId);
        if (!job) return;

        const content = document.getElementById('jobDetailContent');
        const submitBtn = document.getElementById('jobDetailSubmitBtn');

        // Fetch applications for this job
        const apps = isBroker 
            ? DataService.getApplications({ jobId, brokerId: currentBrokerId })
            : DataService.getApplications({ jobId });

        const candidatesMap = {};
        getData('candidates').forEach(c => { candidatesMap[c.id] = c; });

        const brokersMap = {};
        getData('brokers').forEach(b => { brokersMap[b.id] = b; });

        const reqsListHtml = (job.requirements || []).map(r => `
            <li style="margin-bottom: 6px; font-size: 0.8125rem; color: var(--text-secondary); display: flex; align-items: flex-start; gap: 8px;">
                <i class="fas fa-check" style="color: var(--success); margin-top: 3px; font-size: 0.75rem;"></i>
                <span>${Utils.escapeHtml(r)}</span>
            </li>
        `).join('');

        const applicantsHtml = apps.length > 0 ? apps.map(app => {
            const candidate = candidatesMap[app.candidateId] || { fullName: 'Unknown', email: '' };
            const broker = brokersMap[app.brokerId] || { company: 'Direct' };

            return `
                <tr>
                    <td><strong style="color: var(--primary);">${Utils.escapeHtml(app.id)}</strong></td>
                    <td>
                        <div style="font-weight: 600;">${Utils.escapeHtml(candidate.fullName)}</div>
                        <div style="font-size: 0.75rem; color: var(--text-muted);">${Utils.escapeHtml(candidate.email)}</div>
                    </td>
                    ${!isBroker ? `<td>${Utils.escapeHtml(broker.company)}</td>` : ''}
                    <td>${Utils.formatDate(app.appliedDate)}</td>
                    <td>${Utils.getStatusBadge(app.status)}</td>
                </tr>
            `;
        }).join('') : `
            <tr>
                <td colspan="${isBroker ? 4 : 5}" class="empty-state" style="padding: 16px;">
                    <p style="font-size: 0.875rem;">No candidates currently applied for this position.</p>
                </td>
            </tr>
        `;

        content.innerHTML = `
            <!-- Top Requisition Summary -->
            <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; margin-bottom: 20px;">
                <div class="flex-between" style="margin-bottom: 8px;">
                    <h2 style="font-size: 1.25rem; font-weight: 700; margin: 0;">${Utils.escapeHtml(job.title)}</h2>
                    <span class="badge ${job.status === 'open' ? 'badge-open' : 'badge-closed'}">
                        ${job.status === 'open' ? 'Open Requisition' : 'Closed'}
                    </span>
                </div>
                <div style="font-size: 0.8125rem; color: var(--text-secondary); display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 12px;">
                    <span><i class="fas fa-building" style="color: var(--primary); margin-right: 4px;"></i> ${Utils.escapeHtml(job.department)}</span>
                    <span><i class="fas fa-map-marker-alt" style="color: var(--danger); margin-right: 4px;"></i> ${Utils.escapeHtml(job.location)}</span>
                    <span><i class="fas fa-briefcase" style="color: var(--info); margin-right: 4px;"></i> ${job.type}</span>
                    <span><i class="fas fa-users" style="color: var(--success); margin-right: 4px;"></i> ${job.vacancies} Vacancies</span>
                    <span style="font-weight: 600; color: var(--text);"><i class="fas fa-dollar-sign" style="color: var(--warning); margin-right: 4px;"></i> ${Utils.formatCurrency(job.salaryMin)} - ${Utils.formatCurrency(job.salaryMax)}</span>
                </div>
                <div style="font-size: 0.75rem; color: var(--text-muted);">Posted on ${Utils.formatDate(job.createdAt)}</div>
            </div>

            <div style="margin-bottom: 20px;">
                <h4 style="font-size: 0.9375rem; font-weight: 600; margin-bottom: 8px;">Job Overview</h4>
                <p style="font-size: 0.875rem; color: var(--text-secondary); line-height: 1.6;">${Utils.escapeHtml(job.description)}</p>
            </div>

            <div style="margin-bottom: 24px;">
                <h4 style="font-size: 0.9375rem; font-weight: 600; margin-bottom: 8px;">Candidate Requirements</h4>
                <ul style="list-style: none; padding: 0; margin: 0;">
                    ${reqsListHtml}
                </ul>
            </div>

            <!-- Applicants Table Section -->
            <div>
                <h4 style="font-size: 0.9375rem; font-weight: 600; margin-bottom: 12px;">
                    <i class="fas fa-file-alt" style="color: var(--primary); margin-right: 6px;"></i>
                    ${isBroker ? 'Your Submitted Candidates' : 'All Applicants for this Position'} (${apps.length})
                </h4>
                <div class="table-container" style="border: 1px solid var(--border);">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>App ID</th>
                                <th>Candidate</th>
                                ${!isBroker ? '<th>Broker</th>' : ''}
                                <th>Applied Date</th>
                                <th>Current Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${applicantsHtml}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        if (isBroker && job.status === 'open') {
            submitBtn.style.display = 'inline-flex';
            submitBtn.onclick = () => {
                App.closeModal('jobDetailModal');
                openSubmitModalForJob(job.id);
            };
        } else {
            submitBtn.style.display = 'none';
        }

        App.openModal('jobDetailModal');
    };

    /**
     * Toggle job open/close status (HR only)
     */
    window.toggleJobStatus = function(jobId) {
        const job = DataService.getJobById(jobId);
        if (!job) return;

        const newStatus = job.status === 'open' ? 'closed' : 'open';
        const actionLabel = newStatus === 'open' ? 'reopen' : 'close';

        App.confirm(`Are you sure you want to ${actionLabel} the requisition "${job.title}"? ${newStatus === 'closed' ? 'Brokers will no longer be able to submit candidates.' : ''}`, () => {
            const updated = DataService.updateJob(jobId, { status: newStatus });
            if (updated) {
                App.showToast(`Requisition marked as ${newStatus}`, 'success');
                renderJobs();
            } else {
                App.showToast('Failed to change requisition status', 'error');
            }
        });
    };

    /**
     * Open Modal to create new job (HR only)
     */
    window.openAddJobModal = function() {
        const form = document.getElementById('jobForm');
        if (form) form.reset();

        document.getElementById('jobEditId').value = '';
        document.getElementById('jobModalTitle').textContent = 'Post New Job Vacancy';
        document.getElementById('jobStatus').value = 'open';

        App.openModal('jobFormModal');
    };

    /**
     * Open Modal to edit existing job (HR only)
     */
    window.openEditJobModal = function(jobId) {
        const job = DataService.getJobById(jobId);
        if (!job) return;

        document.getElementById('jobEditId').value = job.id;
        document.getElementById('jobModalTitle').textContent = `Edit Requisition (${job.id})`;

        document.getElementById('jobTitle').value = job.title || '';
        document.getElementById('jobDepartment').value = job.department || 'Engineering';
        document.getElementById('jobLocation').value = job.location || '';
        document.getElementById('jobType').value = job.type || 'full-time';
        document.getElementById('jobSalaryMin').value = job.salaryMin || 60000;
        document.getElementById('jobSalaryMax').value = job.salaryMax || 90000;
        document.getElementById('jobVacancies').value = job.vacancies || 1;
        document.getElementById('jobStatus').value = job.status || 'open';
        document.getElementById('jobDescription').value = job.description || '';
        document.getElementById('jobRequirements').value = (job.requirements || []).join('\n');

        App.openModal('jobFormModal');
    };

    /**
     * Delete job requisition (HR only)
     */
    window.deleteJob = function(jobId) {
        const job = DataService.getJobById(jobId);
        if (!job) return;

        App.confirm(`Are you sure you want to permanently delete "${job.title}"? Associated applications will remain in records.`, () => {
            const success = DataService.deleteJob(jobId);
            if (success) {
                App.showToast(`Requisition "${job.title}" deleted`, 'success');
                renderJobs();
            } else {
                App.showToast('Failed to delete job', 'error');
            }
        });
    };

    /**
     * Setup Job Form submission
     */
    function setupJobForm() {
        const form = document.getElementById('jobForm');
        if (!form) return;

        form.addEventListener('submit', (e) => {
            e.preventDefault();

            const editId = document.getElementById('jobEditId').value;
            const title = document.getElementById('jobTitle').value.trim();
            const department = document.getElementById('jobDepartment').value;
            const location = document.getElementById('jobLocation').value.trim();
            const type = document.getElementById('jobType').value;
            const salaryMin = parseInt(document.getElementById('jobSalaryMin').value, 10);
            const salaryMax = parseInt(document.getElementById('jobSalaryMax').value, 10);
            const vacancies = parseInt(document.getElementById('jobVacancies').value, 10);
            const status = document.getElementById('jobStatus').value;
            const description = document.getElementById('jobDescription').value.trim();
            const reqsRaw = document.getElementById('jobRequirements').value.trim();

            if (salaryMin > salaryMax) {
                App.showToast('Minimum salary cannot exceed maximum salary', 'error');
                return;
            }

            const requirements = reqsRaw.split('\n')
                .map(r => r.trim())
                .filter(r => r.length > 0);

            const jobPayload = {
                title,
                department,
                location,
                type,
                salaryMin,
                salaryMax,
                vacancies,
                status,
                description,
                requirements
            };

            if (editId) {
                const updated = DataService.updateJob(editId, jobPayload);
                if (updated) {
                    App.showToast(`Job "${title}" updated successfully!`, 'success');
                    App.closeModal('jobFormModal');
                    renderJobs();
                } else {
                    App.showToast('Failed to update job', 'error');
                }
            } else {
                const created = DataService.addJob(jobPayload);
                if (created) {
                    App.showToast(`Requisition "${title}" created with ID ${created.id}!`, 'success');
                    App.closeModal('jobFormModal');
                    renderJobs();
                } else {
                    App.showToast('Failed to create job', 'error');
                }
            }
        });
    }

    /**
     * Opens modal for submitting candidate to job (Broker)
     */
    window.openSubmitModalForJob = function(jobId) {
        const job = DataService.getJobById(jobId);
        if (!job) return;

        if (job.status === 'closed') {
            App.showToast('This requisition is closed and cannot receive submissions.', 'error');
            return;
        }

        document.getElementById('submitCandidateJobId').value = jobId;
        document.getElementById('submitJobTitleText').textContent = job.title;
        document.getElementById('submitJobMetaText').textContent = `${job.department} • ${job.location} • ${Utils.formatCurrency(job.salaryMin)} - ${Utils.formatCurrency(job.salaryMax)}`;

        const candidateSelect = document.getElementById('submitCandidateSelect');
        const myCandidates = DataService.getCandidates({ brokerId: currentBrokerId });

        if (myCandidates.length === 0) {
            candidateSelect.innerHTML = `<option value="">No candidates registered under your agency</option>`;
        } else {
            candidateSelect.innerHTML = `<option value="">-- Choose Candidate (${myCandidates.length} available) --</option>` +
                myCandidates.map(c => `
                    <option value="${c.id}">${Utils.escapeHtml(c.fullName)} (${c.experience}y exp, ${Utils.escapeHtml(c.education)})</option>
                `).join('');
        }

        document.getElementById('submitCandidateNotes').value = '';
        App.openModal('submitCandidateModal');
    };

    /**
     * Candidate submission handler
     */
    function setupSubmitCandidateForm() {
        const submitBtn = document.getElementById('confirmSubmitAppBtn');
        if (!submitBtn) return;

        submitBtn.addEventListener('click', () => {
            const jobId = document.getElementById('submitCandidateJobId').value;
            const candidateId = document.getElementById('submitCandidateSelect').value;
            const notes = document.getElementById('submitCandidateNotes').value.trim();

            if (!candidateId) {
                App.showToast('Please select a candidate to submit', 'warning');
                return;
            }

            // Check duplicate application
            const existing = DataService.getApplications({ candidateId, jobId });
            if (existing.length > 0) {
                App.showToast('This candidate has already been submitted for this job vacancy!', 'error');
                return;
            }

            const newApp = DataService.addApplication({
                candidateId,
                jobId,
                brokerId: currentBrokerId,
                notes: notes || undefined
            });

            if (newApp) {
                App.showToast('Candidate successfully submitted to HR hiring pipeline!', 'success');
                App.closeModal('submitCandidateModal');
                renderJobs();
            } else {
                App.showToast('Failed to submit application', 'error');
            }
        });
    }
});

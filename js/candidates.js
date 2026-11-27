/**
 * HireFlow - Candidates Management Controller
 * 
 * Supports full CRUD, search, column sorting, pagination, role-based filtering,
 * CV file attachment simulation, and application history exploration.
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

    Navigation.setActive('candidates');

    // UI State
    let currentPage = 1;
    const perPage = 10;
    let currentSort = 'createdAt';
    let currentSortDir = 'desc';
    let searchQuery = '';
    let selectedBroker = isBroker ? currentBrokerId : '';
    let selectedExperience = '';

    // Initialize Page Controls
    setupRoleUI();
    setupFilters();
    setupTableSorting();
    setupCandidateForm();
    checkUrlParams();

    // Initial load
    renderCandidates();

    /**
     * Adapts UI elements according to user role (HR vs Broker).
     */
    function setupRoleUI() {
        if (isBroker) {
            const title = document.getElementById('candidatesPageTitle');
            if (title) title.textContent = 'My Candidates';

            const subtitle = document.getElementById('candidatesPageSubtitle');
            if (subtitle) subtitle.textContent = 'Candidates managed and submitted by your agency.';

            const brokerFilterGroup = document.getElementById('brokerFilterGroup');
            if (brokerFilterGroup) brokerFilterGroup.style.display = 'none';

            const brokerColHeader = document.getElementById('brokerColHeader');
            if (brokerColHeader) brokerColHeader.style.display = 'none';

            const candBrokerGroup = document.getElementById('candBrokerGroup');
            if (candBrokerGroup) candBrokerGroup.style.display = 'none';
        } else {
            // HR Admin - Populate Broker Filter & Form Select
            const brokers = DataService.getBrokers({ status: 'active' });
            const filterBroker = document.getElementById('filterBroker');
            const candBrokerSelect = document.getElementById('candBrokerSelect');

            if (filterBroker) {
                brokers.forEach(b => {
                    const opt = document.createElement('option');
                    opt.value = b.id;
                    opt.textContent = `${b.name} (${b.company})`;
                    filterBroker.appendChild(opt);
                });
            }

            if (candBrokerSelect) {
                candBrokerSelect.innerHTML = '<option value="">-- Select Broker Agency --</option>';
                brokers.forEach(b => {
                    const opt = document.createElement('option');
                    opt.value = b.id;
                    opt.textContent = `${b.company} - ${b.name}`;
                    candBrokerSelect.appendChild(opt);
                });
            }
        }
    }

    /**
     * Checks URL search parameters (e.g. ?search=John or ?action=new).
     */
    function checkUrlParams() {
        const urlParams = new URLSearchParams(window.location.search);
        const searchParam = urlParams.get('search');
        if (searchParam) {
            searchQuery = searchParam;
            const searchInput = document.getElementById('candidateSearch');
            if (searchInput) searchInput.value = searchParam;
        }

        const actionParam = urlParams.get('action');
        if (actionParam === 'new') {
            setTimeout(() => openAddCandidateModal(), 200);
        }
    }

    /**
     * Wire search inputs, filters, and reset button.
     */
    function setupFilters() {
        const searchInput = document.getElementById('candidateSearch');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce(() => {
                searchQuery = searchInput.value.trim();
                currentPage = 1;
                renderCandidates();
            }, 300));
        }

        const topSearch = document.getElementById('topSearchInput');
        if (topSearch) {
            topSearch.addEventListener('input', Utils.debounce(() => {
                searchQuery = topSearch.value.trim();
                if (searchInput) searchInput.value = searchQuery;
                currentPage = 1;
                renderCandidates();
            }, 300));
        }

        const filterBroker = document.getElementById('filterBroker');
        if (filterBroker) {
            filterBroker.addEventListener('change', () => {
                selectedBroker = filterBroker.value;
                currentPage = 1;
                renderCandidates();
            });
        }

        const filterExp = document.getElementById('filterExperience');
        if (filterExp) {
            filterExp.addEventListener('change', () => {
                selectedExperience = filterExp.value;
                currentPage = 1;
                renderCandidates();
            });
        }

        const sortSelect = document.getElementById('sortBy');
        if (sortSelect) {
            sortSelect.addEventListener('change', () => {
                const [sortField, sortDirection] = sortSelect.value.split('-');
                currentSort = sortField;
                currentSortDir = sortDirection;
                currentPage = 1;
                renderCandidates();
            });
        }

        const resetBtn = document.getElementById('resetFiltersBtn');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                searchQuery = '';
                selectedExperience = '';
                if (!isBroker) selectedBroker = '';
                currentSort = 'createdAt';
                currentSortDir = 'desc';

                if (searchInput) searchInput.value = '';
                if (topSearch) topSearch.value = '';
                if (filterBroker) filterBroker.value = '';
                if (filterExp) filterExp.value = '';
                if (sortSelect) sortSelect.value = 'createdAt-desc';

                currentPage = 1;
                renderCandidates();
                App.showToast('Filters have been reset', 'info');
            });
        }
    }

    /**
     * Setup sortable table header click events.
     */
    function setupTableSorting() {
        document.querySelectorAll('th.sortable').forEach(th => {
            th.addEventListener('click', () => {
                const field = th.dataset.sort;
                if (currentSort === field) {
                    currentSortDir = currentSortDir === 'asc' ? 'desc' : 'asc';
                } else {
                    currentSort = field;
                    currentSortDir = 'asc';
                }

                // Update sort select value if matches
                const sortSelect = document.getElementById('sortBy');
                if (sortSelect) {
                    const matchVal = `${currentSort}-${currentSortDir}`;
                    if (Array.from(sortSelect.options).some(o => o.value === matchVal)) {
                        sortSelect.value = matchVal;
                    }
                }

                renderCandidates();
            });
        });
    }

    /**
     * Fetches, filters, sorts, paginates, and renders candidate rows.
     */
    function renderCandidates() {
        const tbody = document.getElementById('candidatesTableBody');
        if (!tbody) return;

        // Fetch candidates with primary filters
        let candidates = DataService.getCandidates({
            brokerId: isBroker ? currentBrokerId : (selectedBroker || undefined),
            search: searchQuery || undefined,
            sortBy: currentSort,
            sortDir: currentSortDir
        });

        // Apply secondary experience filter if selected
        if (selectedExperience) {
            if (selectedExperience === 'entry') {
                candidates = candidates.filter(c => Number(c.experience) <= 2);
            } else if (selectedExperience === 'mid') {
                candidates = candidates.filter(c => Number(c.experience) >= 3 && Number(c.experience) <= 5);
            } else if (selectedExperience === 'senior') {
                candidates = candidates.filter(c => Number(c.experience) >= 6);
            }
        }

        // Apply Pagination
        const paginated = Utils.paginate(candidates, currentPage, perPage);
        const list = paginated.data;

        // Render empty state if no records
        if (list.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="${isBroker ? 7 : 8}" class="empty-state">
                        <i class="fas fa-user-slash"></i>
                        <p>No candidates match your current search or filters.</p>
                        <button class="btn btn-secondary btn-sm" style="margin-top: 12px;" onclick="openAddCandidateModal()">
                            <i class="fas fa-plus"></i> Add New Candidate
                        </button>
                    </td>
                </tr>
            `;
            App.renderPagination('candidatesPagination', 1, 1, () => {});
            return;
        }

        const brokersMap = {};
        getData('brokers').forEach(b => { brokersMap[b.id] = b; });

        tbody.innerHTML = list.map(c => {
            const broker = brokersMap[c.brokerId] || { name: 'Unknown', company: 'Direct' };

            return `
                <tr>
                    <td><strong style="color: var(--primary); font-size: 0.8125rem;">${Utils.escapeHtml(c.id)}</strong></td>
                    <td>
                        <div class="candidate-info">
                            <div class="user-avatar" style="width: 34px; height: 34px; font-size: 0.75rem; background: #eff6ff; color: #1d4ed8;">
                                ${Utils.getInitials(c.fullName)}
                            </div>
                            <div class="candidate-details">
                                <span class="candidate-name" style="font-weight: 600;">${Utils.escapeHtml(c.fullName)}</span>
                                <span style="font-size: 0.75rem; color: var(--text-muted);">${Utils.escapeHtml(c.education || '')}</span>
                            </div>
                        </div>
                    </td>
                    <td>
                        <div style="font-size: 0.8125rem;"><i class="fas fa-envelope" style="width: 14px; color: var(--text-muted);"></i> ${Utils.escapeHtml(c.email)}</div>
                        <div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 2px;"><i class="fas fa-phone" style="width: 14px; color: var(--text-muted);"></i> ${Utils.escapeHtml(c.phone)}</div>
                    </td>
                    <td>${c.age} yrs</td>
                    <td>
                        <span class="badge" style="background: #f1f5f9; color: var(--text); font-weight: 600;">
                            ${c.experience} ${c.experience === 1 ? 'yr' : 'yrs'}
                        </span>
                    </td>
                    ${!isBroker ? `
                        <td>
                            <div style="font-weight: 500;">${Utils.escapeHtml(broker.company)}</div>
                            <div style="font-size: 0.75rem; color: var(--text-muted);">${Utils.escapeHtml(broker.name)}</div>
                        </td>
                    ` : ''}
                    <td style="font-size: 0.8125rem; color: var(--text-secondary);">${Utils.formatDate(c.createdAt)}</td>
                    <td style="text-align: right;">
                        <div class="table-actions" style="justify-content: flex-end;">
                            <button class="btn btn-secondary btn-icon" title="View Profile & Applications" onclick="viewCandidate('${c.id}')">
                                <i class="fas fa-eye"></i>
                            </button>
                            <button class="btn btn-secondary btn-icon" title="Edit Candidate" onclick="openEditCandidateModal('${c.id}')">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-secondary btn-icon" style="color: var(--danger);" title="Delete Candidate" onclick="deleteCandidate('${c.id}')">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');

        // Render Pagination Controls
        App.renderPagination('candidatesPagination', paginated.currentPage, paginated.totalPages, (newPage) => {
            currentPage = newPage;
            renderCandidates();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    /**
     * View complete candidate profile and historical job applications.
     */
    window.viewCandidate = function(candidateId) {
        const candidate = DataService.getCandidateById(candidateId);
        if (!candidate) {
            App.showToast('Candidate not found', 'error');
            return;
        }

        const broker = DataService.getBrokerById(candidate.brokerId) || { name: 'Unknown', company: 'Direct' };
        const applications = DataService.getApplications({ candidateId });
        const jobsMap = {};
        DataService.getJobs().forEach(j => { jobsMap[j.id] = j; });

        const modalContent = document.getElementById('candidateViewContent');
        if (!modalContent) return;

        const appsRowsHtml = applications.length > 0 ? applications.map(app => {
            const job = jobsMap[app.jobId] || { title: 'Unknown Job', department: 'N/A' };
            return `
                <tr>
                    <td><strong style="color: var(--primary);">${Utils.escapeHtml(app.id)}</strong></td>
                    <td>
                        <div style="font-weight: 600;">${Utils.escapeHtml(job.title)}</div>
                        <div style="font-size: 0.75rem; color: var(--text-muted);">${Utils.escapeHtml(job.department)}</div>
                    </td>
                    <td>${Utils.formatDate(app.appliedDate)}</td>
                    <td>${Utils.getStatusBadge(app.status)}</td>
                    <td style="font-size: 0.75rem; color: var(--text-secondary);">${(app.statusHistory || []).length} stage updates</td>
                </tr>
            `;
        }).join('') : `
            <tr>
                <td colspan="5" class="empty-state" style="padding: 20px;">
                    <i class="fas fa-inbox" style="font-size: 1.5rem;"></i>
                    <p style="font-size: 0.875rem;">No job applications submitted yet for this candidate.</p>
                </td>
            </tr>
        `;

        modalContent.innerHTML = `
            <!-- Candidate Header Summary Card -->
            <div style="display: flex; gap: 20px; align-items: center; background: #f8fafc; border: 1px solid var(--border); padding: 20px; border-radius: var(--radius); margin-bottom: 24px;">
                <div class="user-avatar" style="width: 64px; height: 64px; font-size: 1.5rem; background: var(--primary); color: white;">
                    ${Utils.getInitials(candidate.fullName)}
                </div>
                <div style="flex: 1;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <h2 style="font-size: 1.375rem; font-weight: 700; margin: 0;">${Utils.escapeHtml(candidate.fullName)}</h2>
                        <span class="badge" style="background: #e0e7ff; color: #4338ca; font-weight: 600;">${candidate.id}</span>
                    </div>
                    <div style="font-size: 0.875rem; color: var(--text-secondary); margin-top: 4px;">
                        <span><i class="fas fa-briefcase" style="margin-right: 4px;"></i>${candidate.experience} Years Experience</span>
                        <span style="margin: 0 8px;">•</span>
                        <span><i class="fas fa-user" style="margin-right: 4px;"></i>${candidate.age} Years Old</span>
                        <span style="margin: 0 8px;">•</span>
                        <span><i class="fas fa-handshake" style="margin-right: 4px;"></i>${Utils.escapeHtml(broker.company)}</span>
                    </div>
                </div>
            </div>

            <!-- Profile Details Grid -->
            <div class="detail-grid" style="margin-bottom: 24px;">
                <div class="detail-item">
                    <div class="detail-label"><i class="fas fa-envelope"></i> Email Address</div>
                    <div class="detail-value">${Utils.escapeHtml(candidate.email)}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label"><i class="fas fa-phone"></i> Phone Number</div>
                    <div class="detail-value">${Utils.escapeHtml(candidate.phone)}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label"><i class="fas fa-map-marker-alt"></i> Residential Address</div>
                    <div class="detail-value">${Utils.escapeHtml(candidate.address || 'Not specified')}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label"><i class="fas fa-graduation-cap"></i> Education / Degree</div>
                    <div class="detail-value">${Utils.escapeHtml(candidate.education || 'Not specified')}</div>
                </div>
                <div class="detail-item" style="grid-column: span 2;">
                    <div class="detail-label"><i class="fas fa-history"></i> Previous Work Experience</div>
                    <div class="detail-value">${Utils.escapeHtml(candidate.previousWork || 'None recorded')}</div>
                </div>
                <div class="detail-item" style="grid-column: span 2;">
                    <div class="detail-label"><i class="fas fa-sticky-note"></i> Recruiter Notes</div>
                    <div class="detail-value">${Utils.escapeHtml(candidate.notes || 'No specific notes recorded.')}</div>
                </div>
                <div class="detail-item" style="grid-column: span 2;">
                    <div class="detail-label"><i class="fas fa-file-pdf"></i> Resume / CV Attachment</div>
                    <div class="detail-value">
                        <span style="display: inline-flex; align-items: center; gap: 8px; background: #f1f5f9; padding: 6px 12px; border-radius: var(--radius-sm); font-size: 0.8125rem;">
                            <i class="fas fa-file-pdf" style="color: var(--danger);"></i>
                            ${Utils.escapeHtml(candidate.fullName.replace(/\s+/g, '_'))}_CV_Resume.pdf
                            <a href="#" onclick="App.showToast('Demo CV download initiated', 'info'); return false;" style="color: var(--primary); margin-left: 8px; font-weight: 500;">
                                <i class="fas fa-download"></i> Download
                            </a>
                        </span>
                    </div>
                </div>
            </div>

            <!-- Application History Section -->
            <div>
                <div class="flex-between" style="margin-bottom: 12px;">
                    <h3 style="font-size: 1rem; font-weight: 600;">
                        <i class="fas fa-file-alt" style="color: var(--primary); margin-right: 6px;"></i>
                        Application History (${applications.length})
                    </h3>
                </div>
                <div class="table-container" style="border: 1px solid var(--border);">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>App ID</th>
                                <th>Position</th>
                                <th>Applied Date</th>
                                <th>Status</th>
                                <th>Activity</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${appsRowsHtml}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        App.openModal('candidateViewModal');
    };

    /**
     * Opens modal for adding a new candidate.
     */
    window.openAddCandidateModal = function() {
        const form = document.getElementById('candidateForm');
        if (form) form.reset();

        document.getElementById('candidateEditId').value = '';
        document.getElementById('candidateModalTitle').textContent = 'Add New Candidate';
        document.getElementById('candCvFileName').textContent = 'Upload candidate PDF or DOCX file';

        if (!isBroker) {
            const select = document.getElementById('candBrokerSelect');
            if (select) select.value = '';
        }

        App.openModal('candidateFormModal');
    };

    /**
     * Opens modal for editing an existing candidate.
     */
    window.openEditCandidateModal = function(candidateId) {
        const candidate = DataService.getCandidateById(candidateId);
        if (!candidate) return;

        document.getElementById('candidateEditId').value = candidate.id;
        document.getElementById('candidateModalTitle').textContent = `Edit Candidate (${candidate.id})`;

        document.getElementById('candFullName').value = candidate.fullName || '';
        document.getElementById('candEmail').value = candidate.email || '';
        document.getElementById('candPhone').value = candidate.phone || '';
        document.getElementById('candAge').value = candidate.age || '';
        document.getElementById('candExperience').value = candidate.experience || '';
        document.getElementById('candAddress').value = candidate.address || '';
        document.getElementById('candEducation').value = candidate.education || '';
        document.getElementById('candPreviousWork').value = candidate.previousWork || '';
        document.getElementById('candNotes').value = candidate.notes || '';
        document.getElementById('candCvFileName').textContent = `${candidate.fullName.replace(/\s+/g, '_')}_CV.pdf (Attached)`;

        if (!isBroker) {
            const select = document.getElementById('candBrokerSelect');
            if (select) select.value = candidate.brokerId || '';
        }

        App.openModal('candidateFormModal');
    };

    /**
     * Deletes candidate after confirmation dialog.
     */
    window.deleteCandidate = function(candidateId) {
        const candidate = DataService.getCandidateById(candidateId);
        if (!candidate) return;

        App.confirm(`Are you sure you want to permanently delete candidate "${candidate.fullName}"? Associated applications will also be affected.`, () => {
            const success = DataService.deleteCandidate(candidateId);
            if (success) {
                App.showToast(`Candidate ${candidate.fullName} removed successfully`, 'success');
                renderCandidates();
            } else {
                App.showToast('Failed to delete candidate', 'error');
            }
        });
    };

    /**
     * Handle Add/Edit form submission and validation.
     */
    function setupCandidateForm() {
        const form = document.getElementById('candidateForm');
        if (!form) return;

        // Mock CV file upload preview
        const cvInput = document.getElementById('candCvFileInput');
        if (cvInput) {
            cvInput.addEventListener('change', () => {
                if (cvInput.files && cvInput.files[0]) {
                    document.getElementById('candCvFileName').textContent = cvInput.files[0].name;
                }
            });
        }

        form.addEventListener('submit', (e) => {
            e.preventDefault();

            const editId = document.getElementById('candidateEditId').value;
            const fullName = document.getElementById('candFullName').value.trim();
            const email = document.getElementById('candEmail').value.trim();
            const phone = document.getElementById('candPhone').value.trim();
            const age = parseInt(document.getElementById('candAge').value, 10);
            const experience = parseInt(document.getElementById('candExperience').value, 10);
            const address = document.getElementById('candAddress').value.trim();
            const education = document.getElementById('candEducation').value.trim();
            const previousWork = document.getElementById('candPreviousWork').value.trim();
            const notes = document.getElementById('candNotes').value.trim();

            // Broker assignment determination
            let brokerId = isBroker ? currentBrokerId : document.getElementById('candBrokerSelect').value;

            // Form validations
            if (!Utils.validateEmail(email)) {
                App.showToast('Please enter a valid email address', 'error');
                return;
            }

            if (!Utils.validatePhone(phone)) {
                App.showToast('Please enter a valid phone number', 'error');
                return;
            }

            if (!brokerId) {
                App.showToast('Please select a broker agency to assign this candidate to', 'warning');
                return;
            }

            const candidateData = {
                fullName,
                email,
                phone,
                age,
                experience,
                address,
                education,
                previousWork,
                brokerId,
                notes,
                cvFile: `${fullName.replace(/\s+/g, '_')}_CV.pdf`
            };

            if (editId) {
                // Update existing
                const updated = DataService.updateCandidate(editId, candidateData);
                if (updated) {
                    App.showToast(`Candidate "${fullName}" updated successfully!`, 'success');
                    App.closeModal('candidateFormModal');
                    renderCandidates();
                } else {
                    App.showToast('Failed to update candidate', 'error');
                }
            } else {
                // Create new
                const created = DataService.addCandidate(candidateData);
                if (created) {
                    App.showToast(`Candidate "${fullName}" added with ID ${created.id}!`, 'success');
                    App.closeModal('candidateFormModal');
                    renderCandidates();
                } else {
                    App.showToast('Failed to add candidate', 'error');
                }
            }
        });
    }
});

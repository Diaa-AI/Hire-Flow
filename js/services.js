/**
 * HireFlow - Centralized Data Access Layer (DataService)
 * 
 * Provides unified CRUD operations, authentication queries, and analytical
 * aggregations. Acts as the data abstraction layer for localStorage (and future
 * Google Apps Script or REST API integration).
 */

const DataService = {
    // =========================================================================
    // Authentication & Current User
    // =========================================================================

    /**
     * Authenticates a user by matching email and password.
     * @param {string} email - User email address
     * @param {string} password - User password
     * @returns {Object|null} User object if credentials are valid, otherwise null
     */
    authenticate(email, password) {
        if (!email || !password) return null;
        const users = getData('users');
        const cleanEmail = String(email).trim().toLowerCase();
        const user = users.find(u => 
            u.email && u.email.toLowerCase() === cleanEmail && u.password === String(password)
        );
        return user || null;
    },

    /**
     * Retrieves the currently authenticated user from localStorage.
     * @returns {Object|null} Current user object or null if not logged in
     */
    getCurrentUser() {
        const userId = localStorage.getItem('hf_current_user');
        if (!userId) return null;
        const users = getData('users');
        const user = users.find(u => u.id === userId);
        return user || null;
    },

    /**
     * Sets the currently active user session by ID.
     * @param {string} userId - ID of the logged in user
     */
    setCurrentUser(userId) {
        if (userId) {
            localStorage.setItem('hf_current_user', String(userId));
        }
    },

    /**
     * Clears the active user session from localStorage.
     */
    clearCurrentUser() {
        localStorage.removeItem('hf_current_user');
    },

    /**
     * Finds the broker record associated with a given user ID.
     * @param {string} userId - User ID (e.g. 'USR003')
     * @returns {Object|null} Matching broker object or null
     */
    getBrokerForUser(userId) {
        if (!userId) return null;
        const brokers = getData('brokers');
        const broker = brokers.find(b => b.userId === userId);
        return broker || null;
    },

    // =========================================================================
    // Candidates CRUD
    // =========================================================================

    /**
     * Retrieves all candidates matching optional filter criteria.
     * @param {Object} [filters={}] - Filter options
     * @param {string} [filters.brokerId] - Filter by assigned broker ID
     * @param {string} [filters.search] - Search query across fullName, email, and phone
     * @param {string} [filters.sortBy] - Property to sort by (e.g. 'fullName', 'experience', 'createdAt')
     * @param {string} [filters.sortDir='asc'] - Sort direction ('asc' or 'desc')
     * @returns {Array<Object>} Filtered and sorted candidate records
     */
    getCandidates(filters = {}) {
        let candidates = getData('candidates');

        if (filters.brokerId) {
            candidates = candidates.filter(c => c.brokerId === filters.brokerId);
        }

        if (filters.search) {
            const q = filters.search.trim().toLowerCase();
            candidates = candidates.filter(c => 
                (c.fullName && c.fullName.toLowerCase().includes(q)) ||
                (c.email && c.email.toLowerCase().includes(q)) ||
                (c.phone && c.phone.toLowerCase().includes(q))
            );
        }

        if (filters.sortBy) {
            const field = filters.sortBy;
            const dir = (filters.sortDir || 'asc').toLowerCase() === 'desc' ? -1 : 1;

            candidates.sort((a, b) => {
                const valA = a[field] !== undefined ? a[field] : '';
                const valB = b[field] !== undefined ? b[field] : '';

                if (typeof valA === 'number' && typeof valB === 'number') {
                    return (valA - valB) * dir;
                }
                return String(valA).localeCompare(String(valB)) * dir;
            });
        }

        return candidates;
    },

    /**
     * Retrieves a single candidate by ID.
     * @param {string} id - Candidate ID (e.g. 'CND001')
     * @returns {Object|null} Candidate object or null if not found
     */
    getCandidateById(id) {
        if (!id) return null;
        const candidates = getData('candidates');
        return candidates.find(c => c.id === id) || null;
    },

    /**
     * Creates and stores a new candidate with an auto-generated sequential ID.
     * @param {Object} data - Candidate details
     * @returns {Object} Newly created candidate record
     */
    addCandidate(data) {
        const candidates = getData('candidates');
        const id = Utils.generateId('CND', candidates);
        const today = new Date().toISOString().split('T')[0];

        const newCandidate = {
            id,
            fullName: data.fullName || '',
            phone: data.phone || '',
            email: data.email || '',
            age: Number(data.age) || 0,
            address: data.address || '',
            education: data.education || '',
            experience: Number(data.experience) || 0,
            previousWork: data.previousWork || '',
            brokerId: data.brokerId || '',
            cvFile: data.cvFile || '',
            notes: data.notes || '',
            createdAt: data.createdAt || today
        };

        candidates.push(newCandidate);
        setData('candidates', candidates);
        return newCandidate;
    },

    /**
     * Updates an existing candidate record by ID.
     * @param {string} id - Candidate ID
     * @param {Object} data - Updated candidate fields
     * @returns {Object|null} Updated candidate object or null if not found
     */
    updateCandidate(id, data) {
        const candidates = getData('candidates');
        const index = candidates.findIndex(c => c.id === id);
        if (index === -1) return null;

        candidates[index] = {
            ...candidates[index],
            ...data,
            id: candidates[index].id // ID is immutable
        };

        setData('candidates', candidates);
        return candidates[index];
    },

    /**
     * Deletes a candidate record by ID.
     * @param {string} id - Candidate ID
     * @returns {boolean} True if deleted, false if not found
     */
    deleteCandidate(id) {
        const candidates = getData('candidates');
        const initialLength = candidates.length;
        const filtered = candidates.filter(c => c.id !== id);

        if (filtered.length === initialLength) return false;

        setData('candidates', filtered);
        return true;
    },

    // =========================================================================
    // Jobs CRUD
    // =========================================================================

    /**
     * Retrieves all job postings matching optional filter criteria.
     * @param {Object} [filters={}] - Filter options
     * @param {string} [filters.status] - Filter by job status ('open' or 'closed')
     * @param {string} [filters.department] - Filter by department
     * @param {string} [filters.search] - Search across title, department, location, and description
     * @returns {Array<Object>} List of matching jobs
     */
    getJobs(filters = {}) {
        let jobs = getData('jobs');

        if (filters.status) {
            jobs = jobs.filter(j => j.status === filters.status);
        }

        if (filters.department) {
            const dept = filters.department.trim().toLowerCase();
            jobs = jobs.filter(j => j.department && j.department.toLowerCase() === dept);
        }

        if (filters.search) {
            const q = filters.search.trim().toLowerCase();
            jobs = jobs.filter(j =>
                (j.title && j.title.toLowerCase().includes(q)) ||
                (j.department && j.department.toLowerCase().includes(q)) ||
                (j.location && j.location.toLowerCase().includes(q)) ||
                (j.description && j.description.toLowerCase().includes(q))
            );
        }

        return jobs;
    },

    /**
     * Retrieves a single job by ID.
     * @param {string} id - Job ID (e.g. 'JOB001')
     * @returns {Object|null} Job object or null if not found
     */
    getJobById(id) {
        if (!id) return null;
        const jobs = getData('jobs');
        return jobs.find(j => j.id === id) || null;
    },

    /**
     * Creates and stores a new job posting with an auto-generated ID.
     * @param {Object} data - Job details
     * @returns {Object} Newly created job record
     */
    addJob(data) {
        const jobs = getData('jobs');
        const id = Utils.generateId('JOB', jobs);
        const today = new Date().toISOString().split('T')[0];

        const newJob = {
            id,
            title: data.title || '',
            department: data.department || '',
            description: data.description || '',
            requirements: Array.isArray(data.requirements) 
                ? data.requirements 
                : (data.requirements ? [data.requirements] : []),
            salaryMin: Number(data.salaryMin) || 0,
            salaryMax: Number(data.salaryMax) || 0,
            vacancies: Number(data.vacancies) || 1,
            location: data.location || 'Remote',
            type: data.type || 'full-time',
            status: data.status || 'open',
            createdAt: data.createdAt || today
        };

        jobs.push(newJob);
        setData('jobs', jobs);
        return newJob;
    },

    /**
     * Updates an existing job record by ID.
     * @param {string} id - Job ID
     * @param {Object} data - Updated job fields
     * @returns {Object|null} Updated job object or null if not found
     */
    updateJob(id, data) {
        const jobs = getData('jobs');
        const index = jobs.findIndex(j => j.id === id);
        if (index === -1) return null;

        jobs[index] = {
            ...jobs[index],
            ...data,
            id: jobs[index].id // ID is immutable
        };

        setData('jobs', jobs);
        return jobs[index];
    },

    /**
     * Deletes a job posting by ID.
     * @param {string} id - Job ID
     * @returns {boolean} True if deleted, false if not found
     */
    deleteJob(id) {
        const jobs = getData('jobs');
        const initialLength = jobs.length;
        const filtered = jobs.filter(j => j.id !== id);

        if (filtered.length === initialLength) return false;

        setData('jobs', filtered);
        return true;
    },

    // =========================================================================
    // Applications CRUD
    // =========================================================================

    /**
     * Retrieves applications matching optional filters, including cross-referenced search.
     * @param {Object} [filters={}] - Filter criteria
     * @param {string} [filters.brokerId] - Filter by broker ID
     * @param {string} [filters.jobId] - Filter by job ID
     * @param {string} [filters.status] - Filter by application status
     * @param {string} [filters.candidateId] - Filter by candidate ID
     * @param {string} [filters.search] - Search string checked against candidate name & job title
     * @param {string} [filters.dateFrom] - Start appliedDate filter (YYYY-MM-DD)
     * @param {string} [filters.dateTo] - End appliedDate filter (YYYY-MM-DD)
     * @returns {Array<Object>} Filtered applications
     */
    getApplications(filters = {}) {
        let applications = getData('applications');

        if (filters.brokerId) {
            applications = applications.filter(a => a.brokerId === filters.brokerId);
        }

        if (filters.jobId) {
            applications = applications.filter(a => a.jobId === filters.jobId);
        }

        if (filters.status) {
            applications = applications.filter(a => a.status === filters.status);
        }

        if (filters.candidateId) {
            applications = applications.filter(a => a.candidateId === filters.candidateId);
        }

        if (filters.dateFrom) {
            applications = applications.filter(a => a.appliedDate >= filters.dateFrom);
        }

        if (filters.dateTo) {
            applications = applications.filter(a => a.appliedDate <= filters.dateTo);
        }

        if (filters.search) {
            const q = filters.search.trim().toLowerCase();
            const candidates = getData('candidates');
            const jobs = getData('jobs');

            const candMap = new Map(candidates.map(c => [c.id, (c.fullName || '').toLowerCase()]));
            const jobMap = new Map(jobs.map(j => [j.id, (j.title || '').toLowerCase()]));

            applications = applications.filter(app => {
                const candName = candMap.get(app.candidateId) || '';
                const jobTitle = jobMap.get(app.jobId) || '';
                return candName.includes(q) || jobTitle.includes(q);
            });
        }

        return applications;
    },

    /**
     * Retrieves a single application by ID.
     * @param {string} id - Application ID (e.g. 'APP001')
     * @returns {Object|null} Application record or null if not found
     */
    getApplicationById(id) {
        if (!id) return null;
        const applications = getData('applications');
        return applications.find(a => a.id === id) || null;
    },

    /**
     * Creates and stores a new application with status 'submitted' and initial status history.
     * Auto-resolves brokerId from candidate if omitted.
     * @param {Object} data - Application details: { candidateId, jobId, brokerId? }
     * @returns {Object} Newly created application record
     */
    addApplication(data) {
        const applications = getData('applications');
        const id = Utils.generateId('APP', applications);
        const today = new Date().toISOString().split('T')[0];

        let brokerId = data.brokerId;
        if (!brokerId && data.candidateId) {
            const candidate = DataService.getCandidateById(data.candidateId);
            if (candidate) {
                brokerId = candidate.brokerId;
            }
        }

        const newApp = {
            id,
            candidateId: data.candidateId,
            jobId: data.jobId,
            brokerId: brokerId || '',
            status: 'submitted',
            appliedDate: today,
            lastUpdated: today,
            statusHistory: [
                {
                    status: 'submitted',
                    date: today,
                    note: 'Application submitted'
                }
            ]
        };

        applications.push(newApp);
        setData('applications', applications);
        return newApp;
    },

    /**
     * Updates an application status, appending an event to its statusHistory array.
     * @param {string} id - Application ID
     * @param {string} newStatus - New application status
     * @param {string} [note] - Descriptive note for the transition
     * @returns {Object|null} Updated application record or null if not found
     */
    updateApplicationStatus(id, newStatus, note) {
        const applications = getData('applications');
        const index = applications.findIndex(a => a.id === id);
        if (index === -1) return null;

        const app = applications[index];
        const today = new Date().toISOString().split('T')[0];
        const statusNote = note || `Status updated to ${Utils.getStatusLabel(newStatus)}`;

        app.status = newStatus;
        app.lastUpdated = today;

        if (!Array.isArray(app.statusHistory)) {
            app.statusHistory = [];
        }

        app.statusHistory.push({
            status: newStatus,
            date: today,
            note: statusNote
        });

        setData('applications', applications);
        return app;
    },

    // =========================================================================
    // Brokers CRUD
    // =========================================================================

    /**
     * Retrieves all brokers matching optional filter criteria.
     * @param {Object} [filters={}] - Filter options
     * @param {string} [filters.status] - Filter by status ('active' or 'inactive')
     * @param {string} [filters.search] - Search across name, company, email, and phone
     * @returns {Array<Object>} List of brokers
     */
    getBrokers(filters = {}) {
        let brokers = getData('brokers');

        if (filters.status) {
            brokers = brokers.filter(b => b.status === filters.status);
        }

        if (filters.search) {
            const q = filters.search.trim().toLowerCase();
            brokers = brokers.filter(b =>
                (b.name && b.name.toLowerCase().includes(q)) ||
                (b.company && b.company.toLowerCase().includes(q)) ||
                (b.email && b.email.toLowerCase().includes(q)) ||
                (b.phone && b.phone.toLowerCase().includes(q))
            );
        }

        return brokers;
    },

    /**
     * Retrieves a single broker by ID.
     * @param {string} id - Broker ID (e.g. 'BRK001')
     * @returns {Object|null} Broker record or null if not found
     */
    getBrokerById(id) {
        if (!id) return null;
        const brokers = getData('brokers');
        return brokers.find(b => b.id === id) || null;
    },

    /**
     * Creates both a User record (role: 'broker', password: 'demo123') and a linked Broker record.
     * @param {Object} data - Broker creation details
     * @returns {Object} Newly created Broker record
     */
    addBroker(data) {
        const users = getData('users');
        const brokers = getData('brokers');
        const today = new Date().toISOString().split('T')[0];

        // 1. Create linked User record
        const userId = Utils.generateId('USR', users);
        const newUser = {
            id: userId,
            name: data.name || '',
            email: data.email || '',
            password: data.password || 'demo123',
            role: 'broker',
            phone: data.phone || '',
            status: data.status || 'active',
            avatar: Utils.getInitials(data.name || ''),
            createdAt: today
        };
        users.push(newUser);
        setData('users', users);

        // 2. Create Broker record
        const brokerId = Utils.generateId('BRK', brokers);
        const newBroker = {
            id: brokerId,
            userId: userId,
            name: data.name || '',
            email: data.email || '',
            phone: data.phone || '',
            company: data.company || '',
            status: data.status || 'active',
            createdAt: today
        };
        brokers.push(newBroker);
        setData('brokers', brokers);

        return newBroker;
    },

    /**
     * Updates a broker record and synchronizes changes to its linked user record.
     * @param {string} id - Broker ID
     * @param {Object} data - Updated broker fields
     * @returns {Object|null} Updated broker record or null if not found
     */
    updateBroker(id, data) {
        const brokers = getData('brokers');
        const brokerIndex = brokers.findIndex(b => b.id === id);
        if (brokerIndex === -1) return null;

        const currentBroker = brokers[brokerIndex];
        brokers[brokerIndex] = {
            ...currentBroker,
            ...data,
            id: currentBroker.id // ID is immutable
        };

        // Update linked user record if exists
        const users = getData('users');
        const userIndex = users.findIndex(u => u.id === currentBroker.userId);
        if (userIndex !== -1) {
            users[userIndex] = {
                ...users[userIndex],
                name: data.name !== undefined ? data.name : users[userIndex].name,
                email: data.email !== undefined ? data.email : users[userIndex].email,
                phone: data.phone !== undefined ? data.phone : users[userIndex].phone,
                status: data.status !== undefined ? data.status : users[userIndex].status,
                avatar: Utils.getInitials(data.name !== undefined ? data.name : users[userIndex].name)
            };
            setData('users', users);
        }

        setData('brokers', brokers);
        return brokers[brokerIndex];
    },

    // =========================================================================
    // Statistics & Dashboard Metrics
    // =========================================================================

    /**
     * Calculates system-wide KPIs for the HR administrator dashboard.
     * @returns {{ totalCandidates: number, totalApplications: number, activeJobs: number, totalBrokers: number, accepted: number, underReview: number, rejected: number, hired: number }} HR statistics
     */
    getHRStats() {
        const candidates = getData('candidates');
        const applications = getData('applications');
        const jobs = getData('jobs');
        const brokers = getData('brokers');

        return {
            totalCandidates: candidates.length,
            totalApplications: applications.length,
            activeJobs: jobs.filter(j => j.status === 'open').length,
            totalBrokers: brokers.length,
            accepted: applications.filter(a => a.status === 'accepted').length,
            underReview: applications.filter(a => a.status === 'under_review').length,
            rejected: applications.filter(a => a.status === 'rejected').length,
            hired: applications.filter(a => a.status === 'hired').length
        };
    },

    /**
     * Calculates broker-specific metrics for a broker dashboard.
     * @param {string} brokerId - Broker ID
     * @returns {{ totalCandidates: number, totalApplications: number, pending: number, accepted: number, rejected: number, training: number, hired: number }} Broker statistics
     */
    getBrokerStats(brokerId) {
        const candidates = getData('candidates').filter(c => c.brokerId === brokerId);
        const applications = getData('applications').filter(a => a.brokerId === brokerId);

        return {
            totalCandidates: candidates.length,
            totalApplications: applications.length,
            pending: applications.filter(a => ['submitted', 'under_review', 'shortlisted'].includes(a.status)).length,
            accepted: applications.filter(a => a.status === 'accepted').length,
            rejected: applications.filter(a => a.status === 'rejected').length,
            training: applications.filter(a => a.status === 'training').length,
            hired: applications.filter(a => a.status === 'hired').length
        };
    },

    // =========================================================================
    // Chart Aggregations & Reports
    // =========================================================================

    /**
     * Aggregates application count by all 9 possible status states.
     * @returns {Object.<string, number>} Status-to-count map
     */
    getApplicationsByStatus() {
        const counts = {
            submitted: 0,
            under_review: 0,
            shortlisted: 0,
            interview: 0,
            accepted: 0,
            rejected: 0,
            training: 0,
            hired: 0,
            withdrawn: 0
        };

        const applications = getData('applications');
        applications.forEach(app => {
            if (counts.hasOwnProperty(app.status)) {
                counts[app.status]++;
            }
        });

        return counts;
    },

    /**
     * Groups applications by submission month sorted chronologically.
     * @returns {Array<{ month: string, count: number }>} Monthly application series
     */
    getApplicationsOverTime() {
        const applications = getData('applications');
        const monthCounts = {};

        applications.forEach(app => {
            if (app.appliedDate) {
                const month = app.appliedDate.substring(0, 7);
                monthCounts[month] = (monthCounts[month] || 0) + 1;
            }
        });

        const sortedMonths = Object.keys(monthCounts).sort();
        return sortedMonths.map(month => ({
            month,
            count: monthCounts[month]
        }));
    },

    /**
     * Aggregates application counts grouped by job title.
     * @returns {Object.<string, number>} Job title to application count map
     */
    getApplicationsByJob() {
        const applications = getData('applications');
        const jobs = getData('jobs');
        const jobMap = {};

        jobs.forEach(j => {
            jobMap[j.id] = j.title;
        });

        const result = {};
        applications.forEach(app => {
            const title = jobMap[app.jobId] || 'Unknown Position';
            result[title] = (result[title] || 0) + 1;
        });

        return result;
    },

    /**
     * Aggregates application totals and outcomes across all brokers.
     * @returns {Array<{ name: string, company: string, total: number, accepted: number, hired: number, rejected: number }>} Broker performance metrics
     */
    getBrokerPerformance() {
        const brokers = getData('brokers');
        const applications = getData('applications');

        return brokers.map(broker => {
            const brokerApps = applications.filter(a => a.brokerId === broker.id);
            return {
                name: broker.name,
                company: broker.company,
                total: brokerApps.length,
                accepted: brokerApps.filter(a => a.status === 'accepted').length,
                hired: brokerApps.filter(a => a.status === 'hired').length,
                rejected: brokerApps.filter(a => a.status === 'rejected').length
            };
        });
    },

    /**
     * Builds recruitment funnel metrics and key conversion rates based on stages reached.
     * Each stage counts applications that reached that stage or beyond in their statusHistory.
     * @param {Object} [filters={}] - Optional application filters
     * @returns {{ totalApplications: number, acceptanceRate: number, rejectionRate: number, hiringRate: number, funnel: { submitted: number, underReview: number, shortlisted: number, interview: number, accepted: number, hired: number } }} Funnel and conversion rates
     */
    getReportData(filters = {}) {
        const apps = DataService.getApplications(filters);
        const totalApplications = apps.length;

        const funnel = {
            submitted: 0,
            underReview: 0,
            shortlisted: 0,
            interview: 0,
            accepted: 0,
            hired: 0
        };

        apps.forEach(app => {
            const history = Array.isArray(app.statusHistory) ? app.statusHistory : [];
            const hasReached = (status) => history.some(h => h.status === status) || app.status === status;

            if (hasReached('submitted') || totalApplications > 0) funnel.submitted++;
            if (hasReached('under_review')) funnel.underReview++;
            if (hasReached('shortlisted')) funnel.shortlisted++;
            if (hasReached('interview')) funnel.interview++;
            if (hasReached('accepted')) funnel.accepted++;
            if (hasReached('hired')) funnel.hired++;
        });

        const acceptedTotal = apps.filter(a => 
            a.status === 'accepted' || (Array.isArray(a.statusHistory) && a.statusHistory.some(h => h.status === 'accepted'))
        ).length;
        const rejectedTotal = apps.filter(a => a.status === 'rejected').length;
        const hiredTotal = funnel.hired;

        const acceptanceRate = totalApplications > 0 ? Math.round((acceptedTotal / totalApplications) * 100) : 0;
        const rejectionRate = totalApplications > 0 ? Math.round((rejectedTotal / totalApplications) * 100) : 0;
        const hiringRate = totalApplications > 0 ? Math.round((hiredTotal / totalApplications) * 100) : 0;

        return {
            totalApplications,
            acceptanceRate,
            rejectionRate,
            hiringRate,
            funnel
        };
    }
};

// Make globally accessible
window.DataService = DataService;

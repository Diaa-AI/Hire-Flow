/**
 * HireFlow - Demo Data & LocalStorage Management
 * 
 * Provides mock datasets for users, brokers, candidates, jobs, and applications.
 * Handles initial seeding into localStorage and data retrieval/persistence.
 */

/**
 * Deterministically adds days to an ISO date string (YYYY-MM-DD).
 * @param {string} dateStr - Base date in YYYY-MM-DD format
 * @param {number} days - Number of days to add
 * @returns {string} New date in YYYY-MM-DD format
 */
function addDays(dateStr, days) {
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day + days));
    return date.toISOString().split('T')[0];
}

/**
 * Generates deterministic status progression history for an application.
 * @param {string} status - Target status
 * @param {string} appliedDate - Application submission date (YYYY-MM-DD)
 * @param {number} [stepsBeforeEnd=1] - Number of progression steps before terminal status (for rejected/withdrawn)
 * @returns {Array<{status: string, date: string, note: string}>} Array of status history events
 */
function generateStatusHistory(status, appliedDate, stepsBeforeEnd = 1) {
    const NORMAL_PROGRESSION = [
        'submitted',
        'under_review',
        'shortlisted',
        'interview',
        'accepted',
        'training',
        'hired'
    ];

    const STATUS_NOTES = {
        submitted: 'Application received and submitted for review',
        under_review: 'Application is being reviewed by the hiring team',
        shortlisted: 'Candidate profile shortlisted for further consideration',
        interview: 'Interview round scheduled with candidate',
        accepted: 'Candidate successfully evaluated and offer accepted',
        training: 'Candidate enrolled in onboarding and initial training',
        hired: 'Candidate completed onboarding and officially hired',
        rejected: 'Application not selected to move forward at this stage',
        withdrawn: 'Candidate decided to withdraw application'
    };

    const history = [];

    if (NORMAL_PROGRESSION.includes(status)) {
        const targetIndex = NORMAL_PROGRESSION.indexOf(status);
        for (let i = 0; i <= targetIndex; i++) {
            const stepStatus = NORMAL_PROGRESSION[i];
            history.push({
                status: stepStatus,
                date: addDays(appliedDate, i * 5),
                note: STATUS_NOTES[stepStatus] || `Status updated to ${stepStatus}`
            });
        }
    } else if (status === 'rejected' || status === 'withdrawn') {
        const steps = Math.max(1, Math.min(stepsBeforeEnd || 1, NORMAL_PROGRESSION.length - 1));
        for (let i = 0; i < steps; i++) {
            const stepStatus = NORMAL_PROGRESSION[i];
            history.push({
                status: stepStatus,
                date: addDays(appliedDate, i * 5),
                note: STATUS_NOTES[stepStatus] || `Status updated to ${stepStatus}`
            });
        }
        history.push({
            status: status,
            date: addDays(appliedDate, steps * 5),
            note: STATUS_NOTES[status] || `Application ${status}`
        });
    } else {
        history.push({
            status: status,
            date: appliedDate,
            note: `Application marked as ${status}`
        });
    }

    return history;
}

/**
 * Raw demo dataset containing users, brokers, jobs, candidates, and applications.
 */
const DemoData = {
    users: [
        { id: "USR001", name: "Sarah Mitchell", email: "admin@hireflow.com", password: "demo123", role: "hr", phone: "+1-555-0101", status: "active", avatar: "SM", createdAt: "2024-01-15" },
        { id: "USR002", name: "James Wilson", email: "hr2@hireflow.com", password: "demo123", role: "hr", phone: "+1-555-0102", status: "active", avatar: "JW", createdAt: "2024-01-16" },
        { id: "USR003", name: "Ahmed Al-Rashid", email: "broker1@hireflow.com", password: "demo123", role: "broker", phone: "+1-555-0201", status: "active", avatar: "AA", createdAt: "2024-01-20" },
        { id: "USR004", name: "Maria Santos", email: "broker2@hireflow.com", password: "demo123", role: "broker", phone: "+1-555-0202", status: "active", avatar: "MS", createdAt: "2024-01-21" },
        { id: "USR005", name: "David Chen", email: "broker3@hireflow.com", password: "demo123", role: "broker", phone: "+1-555-0203", status: "active", avatar: "DC", createdAt: "2024-01-22" },
        { id: "USR006", name: "Emma Thompson", email: "broker4@hireflow.com", password: "demo123", role: "broker", phone: "+1-555-0204", status: "active", avatar: "ET", createdAt: "2024-01-23" },
        { id: "USR007", name: "Omar Farouk", email: "broker5@hireflow.com", password: "demo123", role: "broker", phone: "+1-555-0205", status: "active", avatar: "OF", createdAt: "2024-01-24" },
        { id: "USR008", name: "Lisa Park", email: "broker6@hireflow.com", password: "demo123", role: "broker", phone: "+1-555-0206", status: "active", avatar: "LP", createdAt: "2024-01-25" },
        { id: "USR009", name: "Robert Johnson", email: "broker7@hireflow.com", password: "demo123", role: "broker", phone: "+1-555-0207", status: "active", avatar: "RJ", createdAt: "2024-01-26" },
        { id: "USR010", name: "Fatima Al-Zahra", email: "broker8@hireflow.com", password: "demo123", role: "broker", phone: "+1-555-0208", status: "active", avatar: "FA", createdAt: "2024-01-27" }
    ],

    brokers: [
        { id: "BRK001", userId: "USR003", name: "Ahmed Al-Rashid", email: "broker1@hireflow.com", phone: "+1-555-0201", company: "Talent Bridge Recruitment", status: "active", createdAt: "2024-01-20" },
        { id: "BRK002", userId: "USR004", name: "Maria Santos", email: "broker2@hireflow.com", phone: "+1-555-0202", company: "Global Staffing Solutions", status: "active", createdAt: "2024-01-21" },
        { id: "BRK003", userId: "USR005", name: "David Chen", email: "broker3@hireflow.com", phone: "+1-555-0203", company: "Premier Hiring Co.", status: "active", createdAt: "2024-01-22" },
        { id: "BRK004", userId: "USR006", name: "Emma Thompson", email: "broker4@hireflow.com", phone: "+1-555-0204", company: "Elite Recruiters", status: "active", createdAt: "2024-01-23" },
        { id: "BRK005", userId: "USR007", name: "Omar Farouk", email: "broker5@hireflow.com", phone: "+1-555-0205", company: "Nexus Talent Agency", status: "active", createdAt: "2024-01-24" },
        { id: "BRK006", userId: "USR008", name: "Lisa Park", email: "broker6@hireflow.com", phone: "+1-555-0206", company: "Pacific Recruitment", status: "active", createdAt: "2024-01-25" },
        { id: "BRK007", userId: "USR009", name: "Robert Johnson", email: "broker7@hireflow.com", phone: "+1-555-0207", company: "Apex Staffing Group", status: "active", createdAt: "2024-01-26" },
        { id: "BRK008", userId: "USR010", name: "Fatima Al-Zahra", email: "broker8@hireflow.com", phone: "+1-555-0208", company: "Diamond HR Solutions", status: "active", createdAt: "2024-01-27" }
    ],

    jobs: [
        {
            id: "JOB001",
            title: "Senior Software Engineer",
            department: "Engineering",
            description: "We are seeking an experienced Senior Software Engineer to design, build, and maintain mission-critical web applications and microservices. You will lead technical design sessions and collaborate across functional teams to ensure top performance.",
            requirements: [
                "5+ years of software development experience",
                "Advanced knowledge of JavaScript (ES6+), TypeScript, and Node.js",
                "Proficiency with modern frontend frameworks (React, Vue, or Angular)",
                "Solid understanding of relational and NoSQL databases",
                "Experience with cloud infrastructure (AWS/GCP) and CI/CD pipelines"
            ],
            salaryMin: 120000,
            salaryMax: 150000,
            vacancies: 3,
            location: "New York, NY",
            type: "full-time",
            status: "open",
            createdAt: "2024-05-01"
        },
        {
            id: "JOB002",
            title: "Marketing Manager",
            department: "Marketing",
            description: "Lead our digital marketing initiatives to increase brand visibility and drive customer acquisition. You will manage multi-channel campaigns, optimize marketing funnels, and analyze performance metrics to ensure maximum ROI.",
            requirements: [
                "4+ years of growth or digital marketing experience",
                "Demonstrated success managing omni-channel campaigns",
                "Expertise with marketing analytics tools and SEO/SEM",
                "Strong copywriting, communication, and storytelling skills",
                "Experience managing paid ad budgets and creative agencies"
            ],
            salaryMin: 80000,
            salaryMax: 100000,
            vacancies: 1,
            location: "San Francisco, CA",
            type: "full-time",
            status: "open",
            createdAt: "2024-05-05"
        },
        {
            id: "JOB003",
            title: "Financial Analyst",
            department: "Finance",
            description: "Provide comprehensive financial modeling, forecasting, and budget variance analysis to support executive strategic decision-making. You will prepare monthly financial packages and partner with department leaders on capital allocation.",
            requirements: [
                "3+ years of financial analysis, corporate finance, or accounting experience",
                "Advanced financial modeling skills in Microsoft Excel",
                "Bachelor's degree in Finance, Accounting, Economics, or related field",
                "Familiarity with ERP and financial planning systems (e.g. NetSuite)",
                "CFA or progress toward designation is an advantage"
            ],
            salaryMin: 70000,
            salaryMax: 90000,
            vacancies: 2,
            location: "Chicago, IL",
            type: "full-time",
            status: "open",
            createdAt: "2024-05-10"
        },
        {
            id: "JOB004",
            title: "HR Coordinator",
            department: "Human Resources",
            description: "Support our people operations team with new hire onboarding, benefits administration, employee records management, and recruiting coordination. You will serve as a primary contact for employee inquiries and ensure workplace compliance.",
            requirements: [
                "2+ years in an HR administration or People Operations role",
                "Working knowledge of employment law and HR compliance standards",
                "Familiarity with HRIS platforms and applicant tracking systems",
                "Exceptional interpersonal communication and organizational skills",
                "Discretion when handling confidential employee information"
            ],
            salaryMin: 55000,
            salaryMax: 65000,
            vacancies: 1,
            location: "New York, NY",
            type: "full-time",
            status: "open",
            createdAt: "2024-05-12"
        },
        {
            id: "JOB005",
            title: "Data Scientist",
            department: "Engineering",
            description: "Apply machine learning and advanced statistical models to solve complex predictive problems across our recruiting and workforce analytics platforms. You will extract actionable insights from large structured and unstructured datasets.",
            requirements: [
                "3+ years of professional experience in data science or predictive modeling",
                "Strong proficiency in Python, R, and SQL",
                "Experience with ML libraries such as scikit-learn, PyTorch, or TensorFlow",
                "Master's or Ph.D. in Computer Science, Statistics, or Quantitative Field",
                "Strong data visualization and storytelling skills"
            ],
            salaryMin: 110000,
            salaryMax: 140000,
            vacancies: 2,
            location: "Remote",
            type: "full-time",
            status: "open",
            createdAt: "2024-05-15"
        },
        {
            id: "JOB006",
            title: "Sales Director",
            department: "Sales",
            description: "Drive enterprise revenue growth by spearheading enterprise sales strategy and building high-performing outbound sales teams. You will negotiate high-value customer contracts and build lasting relationships with executive decision makers.",
            requirements: [
                "7+ years of B2B SaaS sales experience with 3+ years in sales leadership",
                "Proven track record of consistently exceeding enterprise quota targets",
                "Deep experience building outbound sales playbooks and coaching reps",
                "Strong contract negotiation and executive presentation capabilities",
                "Proficiency with Salesforce or HubSpot CRM architectures"
            ],
            salaryMin: 100000,
            salaryMax: 130000,
            vacancies: 1,
            location: "Chicago, IL",
            type: "full-time",
            status: "open",
            createdAt: "2024-05-18"
        },
        {
            id: "JOB007",
            title: "Project Manager",
            department: "Operations",
            description: "Lead cross-departmental operations and tech integration initiatives from kick-off to completion. You will define scope, track milestones, mitigate project risks, and ensure transparent status reporting to executive stakeholders.",
            requirements: [
                "4+ years of technical or operations project management experience",
                "PMP, Scrum Master, or equivalent project certification preferred",
                "Expertise in Agile/Scrum methodologies and project tracking software",
                "Strong conflict resolution, resource management, and budgeting skills",
                "Ability to drive alignment across cross-functional remote teams"
            ],
            salaryMin: 85000,
            salaryMax: 105000,
            vacancies: 2,
            location: "San Francisco, CA",
            type: "contract",
            status: "open",
            createdAt: "2024-05-20"
        },
        {
            id: "JOB008",
            title: "UX Designer",
            department: "Design",
            description: "Create intuitive, engaging user interfaces and seamless user flows across our web and mobile applications. You will conduct user research, build interactive wireframes and prototypes, and work closely with frontend developers.",
            requirements: [
                "3+ years of UX/UI design experience for responsive web applications",
                "Extensive portfolio showing design systems, user flows, and high-fidelity mockups",
                "Mastery of Figma, Sketch, and standard prototyping tools",
                "Experience planning and conducting qualitative user research interviews",
                "Understanding of HTML/CSS capabilities and accessibility standards (WCAG)"
            ],
            salaryMin: 75000,
            salaryMax: 95000,
            vacancies: 2,
            location: "Remote",
            type: "part-time",
            status: "open",
            createdAt: "2024-05-22"
        },
        {
            id: "JOB009",
            title: "Operations Manager",
            department: "Operations",
            description: "Oversee day-to-day business logistics, workflow optimization, and vendor relationships to maintain organizational efficiency. You will design standardized operating procedures and resolve operational bottlenecks across departments.",
            requirements: [
                "5+ years of operational management or business process improvement experience",
                "Demonstrated success implementing efficiency metrics and workflow automation",
                "Strong team leadership, resource allocation, and budget oversight skills",
                "Experience managing vendor contracts and SLA compliance",
                "Analytical mindset with strong problem-solving capabilities"
            ],
            salaryMin: 90000,
            salaryMax: 110000,
            vacancies: 1,
            location: "New York, NY",
            type: "full-time",
            status: "closed",
            createdAt: "2024-05-25"
        },
        {
            id: "JOB010",
            title: "Customer Success Manager",
            department: "Support",
            description: "Ensure customer satisfaction, platform adoption, and account retention for enterprise recruitment clients. You will manage onboarding journeys, conduct strategic business reviews, and identify expansion opportunities.",
            requirements: [
                "3+ years in Customer Success, Account Management, or Client Services",
                "Track record of maintaining low churn rates and driving net expansion",
                "Strong technical acumen with ability to troubleshoot client workflows",
                "Superb presentation, conflict resolution, and communication abilities",
                "Experience using Zendesk, Gainsight, and CRM systems"
            ],
            salaryMin: 65000,
            salaryMax: 80000,
            vacancies: 2,
            location: "Remote",
            type: "full-time",
            status: "open",
            createdAt: "2024-05-28"
        }
    ],

    candidates: [
        // BRK001 (4 candidates)
        {
            id: "CND001",
            fullName: "John Smith",
            phone: "+1-555-1001",
            email: "john.smith@email.com",
            age: 28,
            address: "123 Main St, New York, NY",
            education: "Bachelor's in Computer Science",
            experience: 5,
            previousWork: "Software Developer at TechCorp (3 years)",
            brokerId: "BRK001",
            cvFile: "",
            notes: "Excellent technical problem solver with full-stack capabilities.",
            createdAt: "2024-03-15"
        },
        {
            id: "CND002",
            fullName: "Emily Zhang",
            phone: "+1-555-1002",
            email: "emily.zhang@email.com",
            age: 32,
            address: "450 Broadway Ave, Brooklyn, NY",
            education: "Master's in Software Engineering",
            experience: 8,
            previousWork: "Lead Engineer at DataFlow Systems (4 years)",
            brokerId: "BRK001",
            cvFile: "",
            notes: "Strong system architecture and team mentoring background.",
            createdAt: "2024-03-18"
        },
        {
            id: "CND003",
            fullName: "Lucas Silva",
            phone: "+1-555-1003",
            email: "lucas.silva@email.com",
            age: 26,
            address: "782 Queens Blvd, Queens, NY",
            education: "Bachelor's in Digital Arts & Design",
            experience: 3,
            previousWork: "UI/UX Designer at CreativeMinds (2 years)",
            brokerId: "BRK001",
            cvFile: "",
            notes: "Creative portfolio with clean typography and modern components.",
            createdAt: "2024-03-22"
        },
        {
            id: "CND004",
            fullName: "Amira Patel",
            phone: "+1-555-1004",
            email: "amira.patel@email.com",
            age: 29,
            address: "15 Park Row, Manhattan, NY",
            education: "Master's in Data Science",
            experience: 6,
            previousWork: "Data Analyst at Apex Analytics (3 years)",
            brokerId: "BRK001",
            cvFile: "",
            notes: "Specializes in predictive modeling and natural language processing.",
            createdAt: "2024-03-25"
        },

        // BRK002 (4 candidates)
        {
            id: "CND005",
            fullName: "Marcus Vance",
            phone: "+1-555-1005",
            email: "marcus.vance@email.com",
            age: 34,
            address: "512 Market St, San Francisco, CA",
            education: "Bachelor's in Business Administration",
            experience: 9,
            previousWork: "Senior Marketing Strategist at PulseMedia (4 years)",
            brokerId: "BRK002",
            cvFile: "",
            notes: "High conversion metrics on performance advertising campaigns.",
            createdAt: "2024-03-28"
        },
        {
            id: "CND006",
            fullName: "Jessica Martinez",
            phone: "+1-555-1006",
            email: "jessica.martinez@email.com",
            age: 27,
            address: "890 Mission St, San Francisco, CA",
            education: "Bachelor's in Communications",
            experience: 4,
            previousWork: "Customer Success Lead at SaaSGen (3 years)",
            brokerId: "BRK002",
            cvFile: "",
            notes: "Passionate about client onboarding workflows and product adoption.",
            createdAt: "2024-04-01"
        },
        {
            id: "CND007",
            fullName: "Tyler Brooks",
            phone: "+1-555-1007",
            email: "tyler.brooks@email.com",
            age: 37,
            address: "240 Valencia St, San Francisco, CA",
            education: "Bachelor's in Marketing & Sales",
            experience: 11,
            previousWork: "Enterprise Account Executive at CloudScale (5 years)",
            brokerId: "BRK002",
            cvFile: "",
            notes: "Consistent top performer with strong closing abilities.",
            createdAt: "2024-04-04"
        },
        {
            id: "CND008",
            fullName: "Sophia Kim",
            phone: "+1-555-1008",
            email: "sophia.kim@email.com",
            age: 25,
            address: "1020 Post St, San Francisco, CA",
            education: "Bachelor's in Psychology",
            experience: 2,
            previousWork: "Support Specialist at OmniOS (2 years)",
            brokerId: "BRK002",
            cvFile: "",
            notes: "Great empathy and fast turnaround on complex customer tickets.",
            createdAt: "2024-04-07"
        },

        // BRK003 (4 candidates)
        {
            id: "CND009",
            fullName: "Daniel O'Connor",
            phone: "+1-555-1009",
            email: "daniel.oconnor@email.com",
            age: 31,
            address: "320 Michigan Ave, Chicago, IL",
            education: "Bachelor's in Finance",
            experience: 7,
            previousWork: "Senior Financial Analyst at Citadel Horizon (4 years)",
            brokerId: "BRK003",
            cvFile: "",
            notes: "Thorough financial modeler with acute attention to detail.",
            createdAt: "2024-04-10"
        },
        {
            id: "CND010",
            fullName: "Chloe Dubois",
            phone: "+1-555-1010",
            email: "chloe.dubois@email.com",
            age: 35,
            address: "710 Lake Shore Dr, Chicago, IL",
            education: "Master's in Economics",
            experience: 10,
            previousWork: "Operations Director at Midwest Logistics (5 years)",
            brokerId: "BRK003",
            cvFile: "",
            notes: "Proven experience restructuring supply chains and team operations.",
            createdAt: "2024-04-12"
        },
        {
            id: "CND011",
            fullName: "Kevin Walsh",
            phone: "+1-555-1011",
            email: "kevin.walsh@email.com",
            age: 33,
            address: "145 W Wacker Dr, Chicago, IL",
            education: "Bachelor's in Operations Management",
            experience: 8,
            previousWork: "Project Manager at BuildRight PM (4 years)",
            brokerId: "BRK003",
            cvFile: "",
            notes: "PMP certified with expertise managing cross-functional initiatives.",
            createdAt: "2024-04-15"
        },
        {
            id: "CND012",
            fullName: "Hannah Becker",
            phone: "+1-555-1012",
            email: "hannah.becker@email.com",
            age: 24,
            address: "950 N State St, Chicago, IL",
            education: "Bachelor's in Human Resources",
            experience: 2,
            previousWork: "Recruiting Assistant at Apex Talent (1.5 years)",
            brokerId: "BRK003",
            cvFile: "",
            notes: "Energetic coordinator with high organizational capabilities.",
            createdAt: "2024-04-18"
        },

        // BRK004 (4 candidates)
        {
            id: "CND013",
            fullName: "Ryan Tanaka",
            phone: "+1-555-1013",
            email: "ryan.tanaka@email.com",
            age: 30,
            address: "410 Pine St, Seattle, WA",
            education: "Master's in Computer Science",
            experience: 7,
            previousWork: "Backend Developer at CloudStack (4 years)",
            brokerId: "BRK004",
            cvFile: "",
            notes: "Expert in distributed microservices and container orchestration.",
            createdAt: "2024-04-20"
        },
        {
            id: "CND014",
            fullName: "Olivia Taylor",
            phone: "+1-555-1014",
            email: "olivia.taylor@email.com",
            age: 28,
            address: "820 Pike St, Seattle, WA",
            education: "Bachelor's in Human-Computer Interaction",
            experience: 5,
            previousWork: "Product Designer at StudioCraft (3 years)",
            brokerId: "BRK004",
            cvFile: "",
            notes: "Strong user research focus and interactive Figma wireframing.",
            createdAt: "2024-04-23"
        },
        {
            id: "CND015",
            fullName: "Benjamin Ross",
            phone: "+1-555-1015",
            email: "benjamin.ross@email.com",
            age: 36,
            address: "1230 4th Ave, Seattle, WA",
            education: "Bachelor's in Electrical Engineering",
            experience: 12,
            previousWork: "Principal Architect at NetVelocity (6 years)",
            brokerId: "BRK004",
            cvFile: "",
            notes: "Vast experience in enterprise cloud scaling and security audits.",
            createdAt: "2024-04-26"
        },
        {
            id: "CND016",
            fullName: "Grace Lin",
            phone: "+1-555-1016",
            email: "grace.lin@email.com",
            age: 26,
            address: "560 Olive Way, Seattle, WA",
            education: "Master's in Statistics",
            experience: 3,
            previousWork: "Junior Data Scientist at MetricSphere (2 years)",
            brokerId: "BRK004",
            cvFile: "",
            notes: "Strong machine learning foundation and Python scripting skills.",
            createdAt: "2024-04-29"
        },

        // BRK005 (4 candidates)
        {
            id: "CND017",
            fullName: "Zainab Mansour",
            phone: "+1-555-1017",
            email: "zainab.mansour@email.com",
            age: 29,
            address: "670 Peachtree St NE, Atlanta, GA",
            education: "Master's in Human Resources Management",
            experience: 6,
            previousWork: "HR Generalist at DeltaWorks (3 years)",
            brokerId: "BRK005",
            cvFile: "",
            notes: "Skilled in compliance, benefits, and employee relations.",
            createdAt: "2024-05-02"
        },
        {
            id: "CND018",
            fullName: "Carlos Mendez",
            phone: "+1-555-1018",
            email: "carlos.mendez@email.com",
            age: 35,
            address: "310 Piedmont Ave, Atlanta, GA",
            education: "Bachelor's in Marketing",
            experience: 9,
            previousWork: "Regional Sales Manager at SouthernTech (4 years)",
            brokerId: "BRK005",
            cvFile: "",
            notes: "Consistently delivers quota overachievement and pipeline growth.",
            createdAt: "2024-05-05"
        },
        {
            id: "CND019",
            fullName: "Rachel Adams",
            phone: "+1-555-1019",
            email: "rachel.adams@email.com",
            age: 24,
            address: "180 Juniper St NE, Atlanta, GA",
            education: "Bachelor's in Business Administration",
            experience: 1,
            previousWork: "HR Intern at Global Staffing (1 year)",
            brokerId: "BRK005",
            cvFile: "",
            notes: "Quick learner enthusiastic about developing people operations.",
            createdAt: "2024-05-08"
        },
        {
            id: "CND020",
            fullName: "Ethan Wright",
            phone: "+1-555-1020",
            email: "ethan.wright@email.com",
            age: 27,
            address: "420 Spring St NW, Atlanta, GA",
            education: "Bachelor's in Accounting & Finance",
            experience: 4,
            previousWork: "Financial Auditor at KPMG (2.5 years)",
            brokerId: "BRK005",
            cvFile: "",
            notes: "Solid accounting foundation with experience in corporate variance reporting.",
            createdAt: "2024-05-11"
        },

        // BRK006 (3 candidates)
        {
            id: "CND021",
            fullName: "Nathaniel Price",
            phone: "+1-555-1021",
            email: "nathaniel.price@email.com",
            age: 31,
            address: "1050 SW 6th Ave, Portland, OR",
            education: "Bachelor's in Computer Science",
            experience: 7,
            previousWork: "Senior Frontend Engineer at Cascade Interactive (4 years)",
            brokerId: "BRK006",
            cvFile: "",
            notes: "Deep expertise in modern CSS architectures and modular JS frameworks.",
            createdAt: "2024-05-14"
        },
        {
            id: "CND022",
            fullName: "Maya Gupta",
            phone: "+1-555-1022",
            email: "maya.gupta@email.com",
            age: 33,
            address: "740 NW 12th Ave, Portland, OR",
            education: "Ph.D. in Computational Statistics",
            experience: 8,
            previousWork: "Staff Data Scientist at Northwest Bio (4 years)",
            brokerId: "BRK006",
            cvFile: "",
            notes: "Deep expertise in Bayesian inference and neural network pipelines.",
            createdAt: "2024-05-17"
        },
        {
            id: "CND023",
            fullName: "Brandon Scott",
            phone: "+1-555-1023",
            email: "brandon.scott@email.com",
            age: 26,
            address: "520 SE Grand Ave, Portland, OR",
            education: "Bachelor's in Graphic Design",
            experience: 3,
            previousWork: "UI Designer at RoseCity Labs (2 years)",
            brokerId: "BRK006",
            cvFile: "",
            notes: "Skilled in design token management and micro-interactions.",
            createdAt: "2024-05-20"
        },

        // BRK007 (4 candidates)
        {
            id: "CND024",
            fullName: "Victoria Sterling",
            phone: "+1-555-1024",
            email: "victoria.sterling@email.com",
            age: 38,
            address: "1600 Pennsylvania Ave, Washington, DC",
            education: "Master's in Business Administration (Finance)",
            experience: 11,
            previousWork: "VP of Strategic Finance at Capital Advisors (5 years)",
            brokerId: "BRK007",
            cvFile: "",
            notes: "Experienced executive in M&A financial reviews and investor presentations.",
            createdAt: "2024-05-23"
        },
        {
            id: "CND025",
            fullName: "Liam Murphy",
            phone: "+1-555-1025",
            email: "liam.murphy@email.com",
            age: 30,
            address: "1200 K St NW, Washington, DC",
            education: "Bachelor's in Marketing & PR",
            experience: 6,
            previousWork: "Marketing Campaign Lead at BlueHorizon (3 years)",
            brokerId: "BRK007",
            cvFile: "",
            notes: "Strong storytelling talent across digital platforms and PR channels.",
            createdAt: "2024-05-26"
        },
        {
            id: "CND026",
            fullName: "Samira Khan",
            phone: "+1-555-1026",
            email: "samira.khan@email.com",
            age: 36,
            address: "800 Connecticut Ave NW, Washington, DC",
            education: "Master's in Operations Research",
            experience: 10,
            previousWork: "Senior Operations Director at GovLogistics (5 years)",
            brokerId: "BRK007",
            cvFile: "",
            notes: "Seasoned leader adept at scaling complex inter-organizational processes.",
            createdAt: "2024-05-29"
        },
        {
            id: "CND027",
            fullName: "Derek Robinson",
            phone: "+1-555-1027",
            email: "derek.robinson@email.com",
            age: 25,
            address: "500 E St SW, Washington, DC",
            education: "Bachelor's in Sociology",
            experience: 2,
            previousWork: "Client Support Rep at MetroTech (2 years)",
            brokerId: "BRK007",
            cvFile: "",
            notes: "Empathetic communicator with high customer advocacy scores.",
            createdAt: "2024-06-01"
        },

        // BRK008 (3 candidates)
        {
            id: "CND028",
            fullName: "Alexander Ramos",
            phone: "+1-555-1028",
            email: "alexander.ramos@email.com",
            age: 29,
            address: "200 S Biscayne Blvd, Miami, FL",
            education: "Bachelor's in Computer Engineering",
            experience: 6,
            previousWork: "Full Stack Developer at BrightSun Tech (3 years)",
            brokerId: "BRK008",
            cvFile: "",
            notes: "Full-stack engineer with expertise in React, Node.js, and Redis caching.",
            createdAt: "2024-06-04"
        },
        {
            id: "CND029",
            fullName: "Isabella Rossi",
            phone: "+1-555-1029",
            email: "isabella.rossi@email.com",
            age: 32,
            address: "1100 Brickell Ave, Miami, FL",
            education: "Master's in Project Management",
            experience: 8,
            previousWork: "Agile Project Manager at LatamBridge (4 years)",
            brokerId: "BRK008",
            cvFile: "",
            notes: "Scrum Master with extensive cross-border team delivery experience.",
            createdAt: "2024-06-07"
        },
        {
            id: "CND030",
            fullName: "Tariq Mansour",
            phone: "+1-555-1030",
            email: "tariq.mansour@email.com",
            age: 27,
            address: "450 Ocean Dr, Miami Beach, FL",
            education: "Bachelor's in Finance & Analytics",
            experience: 4,
            previousWork: "Investment Analyst at Palm Capital (3 years)",
            brokerId: "BRK008",
            cvFile: "",
            notes: "Skilled in financial dashboard creation and quantitative forecasting.",
            createdAt: "2024-06-10"
        }
    ],

    applications: [
        // BRK001 (6 apps)
        { id: "APP001", candidateId: "CND001", jobId: "JOB001", brokerId: "BRK001", status: "hired", appliedDate: "2024-06-05" },
        { id: "APP002", candidateId: "CND001", jobId: "JOB005", brokerId: "BRK001", status: "rejected", appliedDate: "2024-06-10", stepsBeforeEnd: 3 },
        { id: "APP003", candidateId: "CND002", jobId: "JOB001", brokerId: "BRK001", status: "accepted", appliedDate: "2024-06-15" },
        { id: "APP004", candidateId: "CND002", jobId: "JOB007", brokerId: "BRK001", status: "under_review", appliedDate: "2024-08-01" },
        { id: "APP005", candidateId: "CND003", jobId: "JOB008", brokerId: "BRK001", status: "submitted", appliedDate: "2024-09-10" },
        { id: "APP006", candidateId: "CND004", jobId: "JOB005", brokerId: "BRK001", status: "interview", appliedDate: "2024-07-20" },

        // BRK002 (6 apps)
        { id: "APP007", candidateId: "CND005", jobId: "JOB002", brokerId: "BRK002", status: "hired", appliedDate: "2024-06-02" },
        { id: "APP008", candidateId: "CND005", jobId: "JOB006", brokerId: "BRK002", status: "shortlisted", appliedDate: "2024-07-15" },
        { id: "APP009", candidateId: "CND006", jobId: "JOB002", brokerId: "BRK002", status: "training", appliedDate: "2024-06-25" },
        { id: "APP010", candidateId: "CND006", jobId: "JOB010", brokerId: "BRK002", status: "rejected", appliedDate: "2024-07-01", stepsBeforeEnd: 2 },
        { id: "APP011", candidateId: "CND007", jobId: "JOB006", brokerId: "BRK002", status: "accepted", appliedDate: "2024-07-10" },
        { id: "APP012", candidateId: "CND008", jobId: "JOB010", brokerId: "BRK002", status: "under_review", appliedDate: "2024-08-15" },

        // BRK003 (6 apps)
        { id: "APP013", candidateId: "CND009", jobId: "JOB003", brokerId: "BRK003", status: "hired", appliedDate: "2024-06-12" },
        { id: "APP014", candidateId: "CND009", jobId: "JOB007", brokerId: "BRK003", status: "withdrawn", appliedDate: "2024-07-05", stepsBeforeEnd: 2 },
        { id: "APP015", candidateId: "CND010", jobId: "JOB003", brokerId: "BRK003", status: "accepted", appliedDate: "2024-06-20" },
        { id: "APP016", candidateId: "CND010", jobId: "JOB009", brokerId: "BRK003", status: "rejected", appliedDate: "2024-06-28", stepsBeforeEnd: 4 },
        { id: "APP017", candidateId: "CND011", jobId: "JOB007", brokerId: "BRK003", status: "interview", appliedDate: "2024-08-05" },
        { id: "APP018", candidateId: "CND012", jobId: "JOB004", brokerId: "BRK003", status: "under_review", appliedDate: "2024-08-20" },

        // BRK004 (6 apps)
        { id: "APP019", candidateId: "CND013", jobId: "JOB001", brokerId: "BRK004", status: "training", appliedDate: "2024-06-18" },
        { id: "APP020", candidateId: "CND013", jobId: "JOB005", brokerId: "BRK004", status: "rejected", appliedDate: "2024-07-12", stepsBeforeEnd: 1 },
        { id: "APP021", candidateId: "CND014", jobId: "JOB008", brokerId: "BRK004", status: "accepted", appliedDate: "2024-07-08" },
        { id: "APP022", candidateId: "CND014", jobId: "JOB007", brokerId: "BRK004", status: "shortlisted", appliedDate: "2024-08-12" },
        { id: "APP023", candidateId: "CND015", jobId: "JOB001", brokerId: "BRK004", status: "under_review", appliedDate: "2024-09-01" },
        { id: "APP024", candidateId: "CND016", jobId: "JOB005", brokerId: "BRK004", status: "submitted", appliedDate: "2024-09-18" },

        // BRK005 (6 apps)
        { id: "APP025", candidateId: "CND017", jobId: "JOB004", brokerId: "BRK005", status: "hired", appliedDate: "2024-06-15" },
        { id: "APP026", candidateId: "CND017", jobId: "JOB010", brokerId: "BRK005", status: "withdrawn", appliedDate: "2024-07-02", stepsBeforeEnd: 3 },
        { id: "APP027", candidateId: "CND018", jobId: "JOB002", brokerId: "BRK005", status: "accepted", appliedDate: "2024-07-18" },
        { id: "APP028", candidateId: "CND018", jobId: "JOB006", brokerId: "BRK005", status: "interview", appliedDate: "2024-08-10" },
        { id: "APP029", candidateId: "CND019", jobId: "JOB004", brokerId: "BRK005", status: "under_review", appliedDate: "2024-08-28" },
        { id: "APP030", candidateId: "CND020", jobId: "JOB003", brokerId: "BRK005", status: "submitted", appliedDate: "2024-09-25" },

        // BRK006 (5 apps)
        { id: "APP031", candidateId: "CND021", jobId: "JOB001", brokerId: "BRK006", status: "training", appliedDate: "2024-06-22" },
        { id: "APP032", candidateId: "CND021", jobId: "JOB008", brokerId: "BRK006", status: "accepted", appliedDate: "2024-07-14" },
        { id: "APP033", candidateId: "CND022", jobId: "JOB005", brokerId: "BRK006", status: "interview", appliedDate: "2024-08-02" },
        { id: "APP034", candidateId: "CND022", jobId: "JOB007", brokerId: "BRK006", status: "rejected", appliedDate: "2024-07-25", stepsBeforeEnd: 2 },
        { id: "APP035", candidateId: "CND023", jobId: "JOB008", brokerId: "BRK006", status: "under_review", appliedDate: "2024-09-05" },

        // BRK007 (5 apps)
        { id: "APP036", candidateId: "CND024", jobId: "JOB003", brokerId: "BRK007", status: "hired", appliedDate: "2024-06-08" },
        { id: "APP037", candidateId: "CND024", jobId: "JOB006", brokerId: "BRK007", status: "shortlisted", appliedDate: "2024-08-08" },
        { id: "APP038", candidateId: "CND025", jobId: "JOB002", brokerId: "BRK007", status: "interview", appliedDate: "2024-08-18" },
        { id: "APP039", candidateId: "CND026", jobId: "JOB009", brokerId: "BRK007", status: "under_review", appliedDate: "2024-09-12" },
        { id: "APP040", candidateId: "CND027", jobId: "JOB010", brokerId: "BRK007", status: "submitted", appliedDate: "2024-10-02" },

        // BRK008 (5 apps)
        { id: "APP041", candidateId: "CND028", jobId: "JOB001", brokerId: "BRK008", status: "accepted", appliedDate: "2024-07-22" },
        { id: "APP042", candidateId: "CND028", jobId: "JOB005", brokerId: "BRK008", status: "shortlisted", appliedDate: "2024-08-25" },
        { id: "APP043", candidateId: "CND029", jobId: "JOB004", brokerId: "BRK008", status: "rejected", appliedDate: "2024-08-04", stepsBeforeEnd: 3 },
        { id: "APP044", candidateId: "CND029", jobId: "JOB007", brokerId: "BRK008", status: "under_review", appliedDate: "2024-09-15" },
        { id: "APP045", candidateId: "CND030", jobId: "JOB003", brokerId: "BRK008", status: "submitted", appliedDate: "2024-10-10" }
    ]
};

/**
 * Retrieves a parsed dataset from localStorage using the 'hf_' key prefix.
 * @param {string} key - Storage key (without 'hf_' prefix)
 * @returns {Array<any>} Parsed array from localStorage or empty array
 */
function getData(key) {
    try {
        const raw = localStorage.getItem('hf_' + key);
        return raw ? JSON.parse(raw) : [];
    } catch (e) {
        console.error(`Error reading ${key} from localStorage:`, e);
        return [];
    }
}

/**
 * Persists an item/array to localStorage using the 'hf_' key prefix.
 * @param {string} key - Storage key (without 'hf_' prefix)
 * @param {any} data - Data payload to serialize
 */
function setData(key, data) {
    try {
        localStorage.setItem('hf_' + key, JSON.stringify(data));
    } catch (e) {
        console.error(`Error writing ${key} to localStorage:`, e);
    }
}

/**
 * Initializes localStorage with seed demo data if 'hf_initialized' is not present.
 * Generates deterministic status histories and lastUpdated timestamps for applications.
 */
function initializeData() {
    if (!localStorage.getItem('hf_initialized')) {
        const processedApplications = DemoData.applications.map(app => {
            const history = generateStatusHistory(app.status, app.appliedDate, app.stepsBeforeEnd);
            const lastUpdated = history.length > 0
                ? history[history.length - 1].date
                : app.appliedDate;

            const appCopy = { ...app };
            delete appCopy.stepsBeforeEnd;
            appCopy.statusHistory = history;
            appCopy.lastUpdated = lastUpdated;
            return appCopy;
        });

        setData('users', DemoData.users);
        setData('brokers', DemoData.brokers);
        setData('candidates', DemoData.candidates);
        setData('jobs', DemoData.jobs);
        setData('applications', processedApplications);
        localStorage.setItem('hf_initialized', 'true');
    }
}

/**
 * Resets all HireFlow localStorage keys (starting with 'hf_') and re-initializes seed data.
 */
function resetData() {
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('hf_')) {
            keysToRemove.push(key);
        }
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));
    initializeData();
}

// Make globally accessible
window.DemoData = DemoData;
window.initializeData = initializeData;
window.getData = getData;
window.setData = setData;
window.resetData = resetData;
window.generateStatusHistory = generateStatusHistory;

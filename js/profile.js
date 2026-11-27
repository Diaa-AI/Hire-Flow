/**
 * HireFlow - Profile Controller
 * 
 * Manages user account profile display, contact information updates,
 * broker agency synchronizations, and credential changes.
 */

document.addEventListener('DOMContentLoaded', () => {
    const currentUser = App.init();
    if (!currentUser) return;

    Navigation.setActive('profile');

    const isBroker = currentUser.role === 'broker';
    let currentBroker = null;

    if (isBroker) {
        currentBroker = DataService.getBrokerForUser(currentUser.id);
    }

    populateProfile();
    setupForms();

    /**
     * Display current user details on card and populate edit form
     */
    function populateProfile() {
        const user = DataService.getCurrentUser();
        if (!user) return;

        // Big Avatar
        const bigAvatar = document.getElementById('profileBigAvatar');
        if (bigAvatar) bigAvatar.textContent = Utils.getInitials(user.name);

        // Card Labels
        document.getElementById('profileCardName').textContent = user.name;
        document.getElementById('profileCardCompany').textContent = isBroker && currentBroker 
            ? currentBroker.company 
            : 'Human Resources Department';

        const roleBadge = document.getElementById('profileRoleBadge');
        if (roleBadge) {
            roleBadge.textContent = isBroker ? 'Recruitment Broker Partner' : 'HR System Administrator';
            roleBadge.className = isBroker ? 'badge badge-interview' : 'badge badge-accepted';
        }

        document.getElementById('profileUserId').textContent = user.id;
        document.getElementById('profileUserEmail').textContent = user.email;
        document.getElementById('profileUserPhone').textContent = user.phone || 'N/A';
        document.getElementById('profileUserJoined').textContent = Utils.formatDate(user.createdAt || '2024-01-15');

        // Form Inputs
        document.getElementById('formProfileName').value = user.name || '';
        document.getElementById('formProfileEmail').value = user.email || '';
        document.getElementById('formProfilePhone').value = user.phone || '';

        if (isBroker && currentBroker) {
            const companyGroup = document.getElementById('brokerCompanyFieldGroup');
            if (companyGroup) companyGroup.style.display = 'block';

            const compInput = document.getElementById('formProfileCompany');
            if (compInput) compInput.value = currentBroker.company || '';
        }
    }

    /**
     * Wire form submissions
     */
    function setupForms() {
        // Edit Profile Form
        const editForm = document.getElementById('editProfileForm');
        if (editForm) {
            editForm.addEventListener('submit', (e) => {
                e.preventDefault();

                const name = document.getElementById('formProfileName').value.trim();
                const email = document.getElementById('formProfileEmail').value.trim();
                const phone = document.getElementById('formProfilePhone').value.trim();
                const bio = document.getElementById('formProfileBio').value.trim();

                if (!Utils.validateEmail(email)) {
                    App.showToast('Please enter a valid email address', 'error');
                    return;
                }

                if (!Utils.validatePhone(phone)) {
                    App.showToast('Please enter a valid phone number', 'error');
                    return;
                }

                // Update users list in localStorage
                const users = getData('users');
                const userIndex = users.findIndex(u => u.id === currentUser.id);

                if (userIndex !== -1) {
                    users[userIndex].name = name;
                    users[userIndex].email = email;
                    users[userIndex].phone = phone;
                    users[userIndex].avatar = Utils.getInitials(name);
                    if (bio) users[userIndex].bio = bio;

                    setData('users', users);

                    // If broker, update matching broker record as well
                    if (isBroker && currentBroker) {
                        const newCompany = document.getElementById('formProfileCompany').value.trim();
                        const brokers = getData('brokers');
                        const brokerIndex = brokers.findIndex(b => b.id === currentBroker.id);

                        if (brokerIndex !== -1) {
                            brokers[brokerIndex].name = name;
                            brokers[brokerIndex].email = email;
                            brokers[brokerIndex].phone = phone;
                            if (newCompany) brokers[brokerIndex].company = newCompany;
                            setData('brokers', brokers);
                            currentBroker = brokers[brokerIndex];
                        }
                    }

                    // Update Top Bar display
                    const userNameEl = document.getElementById('userName');
                    if (userNameEl) userNameEl.textContent = name;

                    const userAvatarEl = document.getElementById('userAvatar');
                    if (userAvatarEl) userAvatarEl.textContent = Utils.getInitials(name);

                    populateProfile();
                    App.showToast('Profile information successfully saved!', 'success');
                } else {
                    App.showToast('Could not find user profile to update', 'error');
                }
            });
        }

        // Change Password Form (Demo)
        const passForm = document.getElementById('changePasswordForm');
        if (passForm) {
            passForm.addEventListener('submit', (e) => {
                e.preventDefault();

                const currentPass = document.getElementById('currentPass').value;
                const newPass = document.getElementById('newPass').value;

                if (!newPass || newPass.length < 4) {
                    App.showToast('New password must be at least 4 characters long', 'warning');
                    return;
                }

                const users = getData('users');
                const userIndex = users.findIndex(u => u.id === currentUser.id);

                if (userIndex !== -1) {
                    users[userIndex].password = newPass;
                    setData('users', users);
                    passForm.reset();
                    App.showToast('Password updated successfully for demo login!', 'success');
                }
            });
        }
    }
});

// ==================== GESTION DU THÈME ====================

class ThemeManager {
    constructor() {
        this.init();
    }

    init() {
        // Charger le thème sauvegardé
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'dark') {
            this.enableDarkMode();
        }
    }

    toggleTheme() {
        if (document.body.classList.contains('dark-mode')) {
            this.enableLightMode();
        } else {
            this.enableDarkMode();
        }
    }

    enableDarkMode() {
        document.body.classList.add('dark-mode');
        localStorage.setItem('theme', 'dark');
        const themeIcon = document.getElementById('themeIcon');
        if (themeIcon) {
            themeIcon.textContent = '☀️';
        }
    }

    enableLightMode() {
        document.body.classList.remove('dark-mode');
        localStorage.setItem('theme', 'light');
        const themeIcon = document.getElementById('themeIcon');
        if (themeIcon) {
            themeIcon.textContent = '🌙';
        }
    }
}

// ==================== GESTION DE L'AUTHENTIFICATION ====================

class AuthManager {
    constructor() {
        this.currentUser = null;
        this.init();
    }

    init() {
        // Vérifier si un utilisateur est déjà connecté
        const savedUser = localStorage.getItem('currentUser');
        if (savedUser) {
            this.currentUser = JSON.parse(savedUser);
            this.showMainApp();
        }
    }

    register(name, email, password, role = 'client') {
        // Récupérer tous les utilisateurs
        const users = this.getUsers();

        // Vérifier si l'email existe déjà
        if (users.find(user => user.email === email)) {
            throw new Error('Cet email est déjà utilisé');
        }

        // Créer le nouvel utilisateur
        const newUser = {
            id: Date.now().toString(),
            name,
            email,
            password: this.hashPassword(password),
            role: role, // 'admin' ou 'client'
            createdAt: new Date().toISOString()
        };

        // Ajouter l'utilisateur
        users.push(newUser);
        localStorage.setItem('users', JSON.stringify(users));

        return newUser;
    }

    login(email, password) {
        const users = this.getUsers();
        const user = users.find(u => u.email === email);

        if (!user) {
            throw new Error('Email ou mot de passe incorrect');
        }

        if (user.password !== this.hashPassword(password)) {
            throw new Error('Email ou mot de passe incorrect');
        }

        // Sauvegarder l'utilisateur connecté
        this.currentUser = user;
        localStorage.setItem('currentUser', JSON.stringify(user));

        return user;
    }

    logout() {
        this.currentUser = null;
        localStorage.removeItem('currentUser');
        this.showLoginPage();
    }

    getUsers() {
        const users = localStorage.getItem('users');
        return users ? JSON.parse(users) : [];
    }

    // Simple hash pour la démo (en production, utiliser bcrypt côté serveur)
    hashPassword(password) {
        let hash = 0;
        for (let i = 0; i < password.length; i++) {
            const char = password.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return hash.toString();
    }

    showMainApp() {
        // Vérifier que l'utilisateur est connecté
        if (!this.currentUser) {
            this.showLoginPage();
            return;
        }

        document.getElementById('loginPage').style.display = 'none';
        document.getElementById('registerPage').style.display = 'none';
        document.getElementById('mainApp').style.display = 'block';
        document.getElementById('userName').textContent = this.currentUser.name;
        
        // Afficher les boutons selon le rôle
        const receiptsBtn = document.getElementById('receiptsBtn');
        const adminPanelBtn = document.getElementById('adminPanelBtn');
        
        if (this.currentUser.role === 'admin') {
            if (adminPanelBtn) adminPanelBtn.style.display = 'inline-block';
            if (receiptsBtn) receiptsBtn.style.display = 'inline-block';
            this.showAdminInterface();
        } else {
            if (receiptsBtn) receiptsBtn.style.display = 'inline-block';
            this.showClientInterface();
        }
    }

    showClientInterface() {
        // Masquer les sections admin
        document.getElementById('adminInterface').style.display = 'none';
        document.getElementById('adminPanel').style.display = 'none';
        document.getElementById('bookingSection').style.display = 'none';
        document.getElementById('receiptsSection').style.display = 'none';
        
        // Afficher l'interface client
        document.getElementById('clientInterface').style.display = 'block';
        this.loadClientTransports();
    }

    showAdminInterface() {
        // Masquer l'interface client
        document.getElementById('clientInterface').style.display = 'none';
        document.getElementById('bookingSection').style.display = 'none';
        document.getElementById('receiptsSection').style.display = 'none';
        document.getElementById('adminPanel').style.display = 'none';
        
        // Afficher les sections admin
        document.getElementById('adminInterface').style.display = 'block';
        
        transportManager.loadTransports();
        transportManager.updateStats();
    }

    loadClientTransports() {
        // Charger tous les transports disponibles de tous les utilisateurs
        const allTransports = [];
        const users = this.getUsers();
        
        users.forEach(user => {
            const userTransports = JSON.parse(localStorage.getItem(`transports_${user.id}`) || '[]');
            allTransports.push(...userTransports.filter(t => t.disponible !== false));
        });
        
        this.renderClientTransports(allTransports);
    }

    renderClientTransports(transports) {
        const container = document.getElementById('clientTransportsList');
        if (transports.length === 0) {
            container.innerHTML = '<div class="empty-state"><p>Aucun véhicule disponible pour le moment.</p></div>';
            return;
        }

        container.innerHTML = transports.map(transport => `
            <div class="transport-card ${transport.category}">
                <div class="transport-header">
                    <div class="transport-title">
                        <div class="transport-badges">
                            <span class="badge ${transport.category}">
                                ${transport.category === 'vehicule' ? '🚗' : '⛴️'} ${transport.category === 'vehicule' ? 'Véhicule' : 'Maritime/Fluvial'}
                            </span>
                        </div>
                        <h3>${transport.name}</h3>
                    </div>
                </div>
                <div class="transport-info">
                    <p><strong>Type:</strong> ${transport.type}</p>
                    <p><strong>Capacité:</strong> ${transport.capacite || 'N/A'} personnes</p>
                    <p><strong>Ville:</strong> ${transport.ville || 'Bujumbura'}</p>
                    ${transport.prixJour ? `<p><strong>Prix/jour:</strong> ${transport.prixJour.toLocaleString()} FBu</p>` : ''}
                    ${transport.prixTrajet ? `<p><strong>Prix/trajet:</strong> ${transport.prixTrajet.toLocaleString()} FBu</p>` : ''}
                </div>
                ${transport.description ? `
                    <div class="transport-description">
                        <p>${transport.description}</p>
                    </div>
                ` : ''}
                <div class="transport-actions">
                    <button class="btn btn-primary" onclick="startBooking('${transport.id}')">
                        Réserver ce véhicule
                    </button>
                </div>
            </div>
        `).join('');
    }

    loadAdminRequests() {
        const requests = reservationManager.getAllReservations();
        this.renderAdminRequests(requests);
    }

    renderAdminRequests(requests) {
        const container = document.getElementById('adminRequestsList');
        if (requests.length === 0) {
            container.innerHTML = '<div class="empty-state"><p>Aucune demande en attente.</p></div>';
            return;
        }

        container.innerHTML = requests.map(request => `
            <div class="transport-card">
                <div class="transport-header">
                    <div class="transport-title">
                        <h3>Demande #${request.id.slice(-6)}</h3>
                        <span class="badge ${request.status}">${request.status === 'en_attente' ? '⏳ En attente' : request.status === 'validee' ? '✅ Validée' : '❌ Rejetée'}</span>
                    </div>
                </div>
                <div class="transport-info">
                    <p><strong>Client:</strong> ${request.clientName}</p>
                    <p><strong>Email:</strong> ${request.clientEmail}</p>
                    <p><strong>Véhicule:</strong> ${request.vehicleName}</p>
                    <p><strong>Passagers:</strong> ${request.passengers}</p>
                    <p><strong>Durée:</strong> ${request.duration} heures</p>
                    <p><strong>Destination:</strong> ${request.address}</p>
                    <p><strong>Objectif:</strong> ${request.objective}</p>
                    <p><strong>Date:</strong> ${new Date(request.createdAt).toLocaleDateString('fr-FR')}</p>
                </div>
                ${request.status === 'en_attente' ? `
                    <div class="transport-actions">
                        <button class="btn btn-success" onclick="approveRequest('${request.id}')">✅ Valider</button>
                        <button class="btn btn-danger" onclick="rejectRequest('${request.id}')">❌ Rejeter</button>
                    </div>
                ` : ''}
            </div>
        `).join('');
    }

    showLoginPage() {
        document.getElementById('loginPage').style.display = 'flex';
        document.getElementById('registerPage').style.display = 'none';
        document.getElementById('mainApp').style.display = 'none';
    }

    showRegisterPage() {
        document.getElementById('loginPage').style.display = 'none';
        document.getElementById('registerPage').style.display = 'flex';
        document.getElementById('mainApp').style.display = 'none';
    }
}

// ==================== GESTION DES RÉSERVATIONS ====================

class ReservationManager {
    constructor() {
        this.reservations = [];
    }

    loadReservations() {
        const saved = localStorage.getItem('reservations');
        this.reservations = saved ? JSON.parse(saved) : [];
        return this.reservations;
    }

    saveReservations() {
        localStorage.setItem('reservations', JSON.stringify(this.reservations));
    }

    createReservation(reservationData) {
        const reservation = {
            id: Date.now().toString(),
            ...reservationData,
            status: 'en_attente', // en_attente, validee, rejetee
            createdAt: new Date().toISOString()
        };

        this.reservations.unshift(reservation);
        this.saveReservations();
        return reservation;
    }

    updateReservationStatus(id, status) {
        const index = this.reservations.findIndex(r => r.id === id);
        if (index !== -1) {
            this.reservations[index].status = status;
            this.reservations[index].updatedAt = new Date().toISOString();
            this.saveReservations();
        }
    }

    getReservationsByUser(userId) {
        return this.reservations.filter(r => r.userId === userId);
    }

    getAllReservations() {
        return this.reservations;
    }
}

// ==================== GESTION DES TRANSPORTS ====================

class TransportManager {
    constructor() {
        this.transports = [];
        this.editingId = null;
    }

    getStorageKey() {
        return `transports_${authManager.currentUser.id}`;
    }

    loadTransports() {
        const saved = localStorage.getItem(this.getStorageKey());
        this.transports = saved ? JSON.parse(saved) : [];
        this.renderTransports();
    }

    saveTransports() {
        localStorage.setItem(this.getStorageKey(), JSON.stringify(this.transports));
    }

    addTransport(transportData) {
        const transport = {
            id: Date.now().toString(),
            ...transportData,
            disponible: transportData.disponible === 'true' || transportData.disponible === true,
            capacite: parseInt(transportData.capacite) || 0,
            createdAt: new Date().toISOString(),
            userId: authManager.currentUser.id
        };

        this.transports.unshift(transport);
        this.saveTransports();
        this.renderTransports();
        this.updateStats();
        
        // Réinitialiser le formulaire
        document.getElementById('transportForm').reset();
        
        return transport;
    }

    updateTransport(id, transportData) {
        const index = this.transports.findIndex(t => t.id === id);
        if (index !== -1) {
            this.transports[index] = {
                ...this.transports[index],
                ...transportData,
                disponible: transportData.disponible === 'true' || transportData.disponible === true,
                capacite: parseInt(transportData.capacite) || this.transports[index].capacite,
                updatedAt: new Date().toISOString()
            };
            this.saveTransports();
            this.renderTransports();
            this.updateStats();
        }
    }

    deleteTransport(id) {
        if (confirm('Êtes-vous sûr de vouloir supprimer ce transport ?')) {
            this.transports = this.transports.filter(t => t.id !== id);
            this.saveTransports();
            this.renderTransports();
            this.updateStats();
        }
    }

    getTransport(id) {
        return this.transports.find(t => t.id === id);
    }

    filterTransports(searchTerm, category) {
        return this.transports.filter(transport => {
            const matchesSearch = !searchTerm || 
                transport.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                transport.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
                transport.description.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCategory = !category || transport.category === category;

            return matchesSearch && matchesCategory;
        });
    }

    renderTransports() {
        const searchTerm = document.getElementById('searchInput').value;
        const category = document.getElementById('filterCategory').value;
        const filteredTransports = this.filterTransports(searchTerm, category);

        const container = document.getElementById('transportsList');
        const emptyState = document.getElementById('emptyState');

        if (filteredTransports.length === 0) {
            container.innerHTML = '';
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';
        container.innerHTML = filteredTransports.map(transport => this.createTransportCard(transport)).join('');
    }

    createTransportCard(transport) {
        const categoryIcons = {
            vehicule: '🚗',
            maritime: '⛴️'
        };

        const categoryLabels = {
            vehicule: 'Véhicule',
            maritime: 'Maritime/Fluvial'
        };

        return `
            <div class="transport-card ${transport.category}">
                <div class="transport-header">
                    <div class="transport-title">
                        <div class="transport-badges">
                            <span class="badge ${transport.category}">
                                ${categoryIcons[transport.category]} ${categoryLabels[transport.category]}
                            </span>
                            ${transport.disponible !== false ? '<span class="badge success">✅ Disponible</span>' : '<span class="badge danger">❌ Non disponible</span>'}
                        </div>
                        <h3>${this.escapeHtml(transport.name)}</h3>
                    </div>
                    <div class="transport-actions">
                        <button class="btn btn-success btn-small" onclick="transportManager.startEdit('${transport.id}')">
                            ✏️ Modifier
                        </button>
                        <button class="btn btn-danger btn-small" onclick="transportManager.deleteTransport('${transport.id}')">
                            🗑️ Supprimer
                        </button>
                    </div>
                </div>
                <div class="transport-info">
                    <p><strong>Type:</strong> ${this.escapeHtml(transport.type)}</p>
                    <p><strong>Ville:</strong> ${this.escapeHtml(transport.ville || 'Bujumbura')}</p>
                    <p><strong>Capacité:</strong> ${transport.capacite || 'N/A'} personnes</p>
                    <p><strong>Ajouté le:</strong> ${new Date(transport.createdAt).toLocaleDateString('fr-FR')}</p>
                </div>
                ${transport.description ? `
                    <div class="transport-description">
                        <p>${this.escapeHtml(transport.description)}</p>
                    </div>
                ` : ''}
            </div>
        `;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    startEdit(id) {
        const transport = this.getTransport(id);
        if (!transport) return;

        this.editingId = id;

        // Remplir le formulaire
        document.getElementById('transportName').value = transport.name;
        document.getElementById('transportCategory').value = transport.category;
        document.getElementById('transportType').value = transport.type;
        document.getElementById('transportVille').value = transport.ville || 'Bujumbura';
        document.getElementById('transportCapacite').value = transport.capacite || '';
        document.getElementById('transportDisponible').value = transport.disponible !== false ? 'true' : 'false';
        document.getElementById('transportDescription').value = transport.description || '';

        // Changer le texte du bouton
        document.getElementById('submitBtnText').textContent = 'Mettre à jour le transport';
        document.getElementById('cancelBtn').style.display = 'inline-block';

        // Scroll vers le formulaire
        document.querySelector('.add-section').scrollIntoView({ behavior: 'smooth' });
    }

    cancelEdit() {
        this.editingId = null;
        document.getElementById('transportForm').reset();
        document.getElementById('submitBtnText').textContent = 'Ajouter le transport';
        document.getElementById('cancelBtn').style.display = 'none';
    }

    updateStats() {
        const total = this.transports.length;
        const vehicules = this.transports.filter(t => t.category === 'vehicule').length;
        const maritimes = this.transports.filter(t => t.category === 'maritime').length;
        const disponibles = this.transports.filter(t => t.disponible !== false).length;

        document.getElementById('statTotal').textContent = total;
        document.getElementById('statVehicules').textContent = vehicules;
        document.getElementById('statMaritimes').textContent = maritimes;
        document.getElementById('statDisponibles').textContent = disponibles;
    }
}

// ==================== INITIALISATION ====================

const themeManager = new ThemeManager();
const authManager = new AuthManager();
const transportManager = new TransportManager();
const reservationManager = new ReservationManager();

// Créer un admin par défaut si aucun utilisateur n'existe
function initializeDefaultAdmin() {
    const users = authManager.getUsers();
    const adminEmail = 'admin@transportconnect.bi';
    const adminPassword = 'admin123';
    const adminPasswordHash = authManager.hashPassword(adminPassword);
    
    // Chercher si l'admin existe déjà
    const existingAdmin = users.find(u => u.email === adminEmail);
    
    if (!existingAdmin) {
        // Créer l'admin s'il n'existe pas
        try {
            authManager.register('Administrateur', adminEmail, adminPassword, 'admin');
            console.log('Compte admin créé avec succès');
        } catch (error) {
            console.error('Erreur lors de la création de l\'admin:', error);
        }
    } else {
        // Vérifier que le mot de passe hashé est correct
        if (existingAdmin.password !== adminPasswordHash) {
            // Mettre à jour le mot de passe de l'admin
            const adminIndex = users.findIndex(u => u.email === adminEmail);
            if (adminIndex !== -1) {
                users[adminIndex].password = adminPasswordHash;
                users[adminIndex].role = 'admin'; // S'assurer que le rôle est admin
                localStorage.setItem('users', JSON.stringify(users));
                console.log('Mot de passe admin mis à jour');
            }
        }
    }
}

// Initialiser l'admin après que authManager soit créé
initializeDefaultAdmin();

// Fonction utilitaire pour réinitialiser le compte admin (à utiliser en cas de problème)
// Vous pouvez l'appeler depuis la console du navigateur: resetAdminAccount()
window.resetAdminAccount = function() {
    const users = authManager.getUsers();
    const adminEmail = 'admin@transportconnect.bi';
    const adminPassword = 'admin123';
    const adminPasswordHash = authManager.hashPassword(adminPassword);
    
    // Supprimer l'ancien admin s'il existe
    const filteredUsers = users.filter(u => u.email !== adminEmail);
    
    // Créer un nouvel admin
    const newAdmin = {
        id: Date.now().toString(),
        name: 'Administrateur',
        email: adminEmail,
        password: adminPasswordHash,
        role: 'admin',
        createdAt: new Date().toISOString()
    };
    
    filteredUsers.push(newAdmin);
    localStorage.setItem('users', JSON.stringify(filteredUsers));
    
    console.log('Compte admin réinitialisé avec succès!');
    console.log('Email: admin@transportconnect.bi');
    console.log('Mot de passe: admin123');
    alert('Compte admin réinitialisé avec succès!\nEmail: admin@transportconnect.bi\nMot de passe: admin123');
};

// ==================== EVENT LISTENERS ====================

// Attendre que le DOM soit chargé
document.addEventListener('DOMContentLoaded', () => {
    // Formulaire de connexion
    document.getElementById('loginForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;
        const errorDiv = document.getElementById('loginError');

        try {
            authManager.login(email, password);
            authManager.showMainApp();
            e.target.reset();
            errorDiv.classList.remove('show');
        } catch (error) {
            errorDiv.textContent = error.message;
            errorDiv.classList.add('show');
        }
    });

    // Formulaire d'inscription
    document.getElementById('registerForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('registerName').value;
        const email = document.getElementById('registerEmail').value;
        const password = document.getElementById('registerPassword').value;
        const confirmPassword = document.getElementById('registerConfirmPassword').value;
        const errorDiv = document.getElementById('registerError');

        try {
            if (password !== confirmPassword) {
                throw new Error('Les mots de passe ne correspondent pas');
            }

            if (password.length < 6) {
                throw new Error('Le mot de passe doit contenir au moins 6 caractères');
            }

            authManager.register(name, email, password);
            authManager.login(email, password);
            authManager.showMainApp();
            e.target.reset();
            errorDiv.classList.remove('show');
        } catch (error) {
            errorDiv.textContent = error.message;
            errorDiv.classList.add('show');
        }
    });

    // Basculer entre connexion et inscription
    document.getElementById('showRegister').addEventListener('click', (e) => {
        e.preventDefault();
        authManager.showRegisterPage();
    });

    document.getElementById('showLogin').addEventListener('click', (e) => {
        e.preventDefault();
        authManager.showLoginPage();
    });

    // Déconnexion
    document.getElementById('logoutBtn').addEventListener('click', () => {
        if (confirm('Êtes-vous sûr de vouloir vous déconnecter ?')) {
            authManager.logout();
        }
    });

    // Formulaire de transport
    document.getElementById('transportForm').addEventListener('submit', (e) => {
        e.preventDefault();

        const transportData = {
            name: document.getElementById('transportName').value,
            category: document.getElementById('transportCategory').value,
            type: document.getElementById('transportType').value,
            ville: document.getElementById('transportVille').value,
            capacite: document.getElementById('transportCapacite').value,
            disponible: document.getElementById('transportDisponible').value,
            description: document.getElementById('transportDescription').value
        };

        if (transportManager.editingId) {
            transportManager.updateTransport(transportManager.editingId, transportData);
            transportManager.cancelEdit();
        } else {
            transportManager.addTransport(transportData);
        }
    });

    // Bouton annuler
    document.getElementById('cancelBtn').addEventListener('click', () => {
        transportManager.cancelEdit();
    });

    // Filtres
    document.getElementById('searchInput').addEventListener('input', () => {
        transportManager.renderTransports();
    });

    document.getElementById('filterCategory').addEventListener('change', () => {
        transportManager.renderTransports();
    });

    // Basculer le thème
    const themeToggleBtn = document.getElementById('themeToggle');
    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', () => {
            themeManager.toggleTheme();
        });
    }

    // Bouton reçus
    const receiptsBtn = document.getElementById('receiptsBtn');
    if (receiptsBtn) {
        receiptsBtn.addEventListener('click', () => {
            showReceipts();
        });
    }

    // Bouton panel admin
    const adminPanelBtn = document.getElementById('adminPanelBtn');
    if (adminPanelBtn) {
        adminPanelBtn.addEventListener('click', () => {
            showAdminPanel();
        });
    }

    // Bouton retour accueil
    const backToMainBtn = document.getElementById('backToMainBtn');
    if (backToMainBtn) {
        backToMainBtn.addEventListener('click', () => {
            showMainInterface();
        });
    }

    // Formulaire de réservation
    const bookingForm = document.getElementById('bookingForm');
    if (bookingForm) {
        bookingForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const bookingData = {
                clientName: authManager.currentUser.name,
                clientEmail: authManager.currentUser.email,
                vehicleName: selectedTransport.name,
                vehicleId: selectedTransport.id,
                passengers: document.getElementById('bookingPassengers').value,
                duration: document.getElementById('bookingDuration').value,
                objective: document.getElementById('bookingObjective').value,
                address: document.getElementById('bookingAddress').value,
                userId: authManager.currentUser.id
            };

            reservationManager.createReservation(bookingData);
            alert('Réservation créée avec succès ! Elle sera traitée par l\'administrateur.');
            
            // Réinitialiser le formulaire
            e.target.reset();
            cancelBooking();
        });
    }

    // Bouton annuler réservation
    const cancelBookingBtn = document.getElementById('cancelBookingBtn');
    if (cancelBookingBtn) {
        cancelBookingBtn.addEventListener('click', () => {
            cancelBooking();
        });
    }

    // Filtres pour l'interface client
    const clientSearchInput = document.getElementById('clientSearchInput');
    if (clientSearchInput) {
        clientSearchInput.addEventListener('input', () => {
            filterClientTransports();
        });
    }

    const clientFilterCategory = document.getElementById('clientFilterCategory');
    if (clientFilterCategory) {
        clientFilterCategory.addEventListener('change', () => {
            filterClientTransports();
        });
    }

    const clientFilterVille = document.getElementById('clientFilterVille');
    if (clientFilterVille) {
        clientFilterVille.addEventListener('change', () => {
            filterClientTransports();
        });
    }

    // Filtres pour les reçus
    const receiptsSearchInput = document.getElementById('receiptsSearchInput');
    if (receiptsSearchInput) {
        receiptsSearchInput.addEventListener('input', () => {
            filterReceipts();
        });
    }

    const receiptsStatusFilter = document.getElementById('receiptsStatusFilter');
    if (receiptsStatusFilter) {
        receiptsStatusFilter.addEventListener('change', () => {
            filterReceipts();
        });
    }
}); // Fin DOMContentLoaded

// ==================== FONCTIONS GLOBALES ====================

// Variables globales pour la réservation
let selectedTransport = null;

// Fonction pour commencer une réservation
function startBooking(transportId) {
    // Trouver le transport sélectionné
    const allTransports = [];
    const users = authManager.getUsers();
    
    users.forEach(user => {
        const userTransports = JSON.parse(localStorage.getItem(`transports_${user.id}`) || '[]');
        allTransports.push(...userTransports);
    });
    
    selectedTransport = allTransports.find(t => t.id === transportId);
    
    if (selectedTransport) {
        document.getElementById('bookingVehicle').value = selectedTransport.name;
        document.getElementById('bookingSection').style.display = 'block';
        document.getElementById('clientInterface').style.display = 'none';
        document.getElementById('backToMainBtn').style.display = 'inline-block';
    }
}

// Fonction pour annuler une réservation
function cancelBooking() {
    document.getElementById('bookingSection').style.display = 'none';
    document.getElementById('clientInterface').style.display = 'block';
    document.getElementById('backToMainBtn').style.display = 'none';
    selectedTransport = null;
}

// Fonction pour approuver une demande
function approveRequest(requestId) {
    reservationManager.updateReservationStatus(requestId, 'validee');
    authManager.loadAdminRequests();
    alert('Demande approuvée avec succès !');
}

// Fonction pour rejeter une demande
function rejectRequest(requestId) {
    reservationManager.updateReservationStatus(requestId, 'rejetee');
    authManager.loadAdminRequests();
    alert('Demande rejetée.');
}

// Fonction pour afficher les reçus
function showReceipts() {
    document.getElementById('receiptsSection').style.display = 'block';
    document.getElementById('clientInterface').style.display = 'none';
    document.getElementById('adminInterface').style.display = 'none';
    document.getElementById('adminPanel').style.display = 'none';
    document.getElementById('bookingSection').style.display = 'none';
    document.getElementById('backToMainBtn').style.display = 'inline-block';
    
    // Charger les reçus de l'utilisateur
    loadUserReceipts();
}

// Fonction pour charger les reçus de l'utilisateur
function loadUserReceipts() {
    const userReceipts = reservationManager.getReservationsByUser(authManager.currentUser.id);
    renderUserReceipts(userReceipts);
}

// Fonction pour afficher les reçus de l'utilisateur
function renderUserReceipts(receipts) {
    const container = document.getElementById('receiptsList');
    if (receipts.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>Aucun reçu trouvé.</p></div>';
        return;
    }

    container.innerHTML = receipts.map(receipt => `
        <div class="transport-card">
            <div class="transport-header">
                <div class="transport-title">
                    <h3>Reçu #${receipt.id.slice(-6)}</h3>
                    <span class="badge ${receipt.status}">${receipt.status === 'en_attente' ? '⏳ En attente' : receipt.status === 'validee' ? '✅ Validée' : '❌ Rejetée'}</span>
                </div>
            </div>
            <div class="transport-info">
                <p><strong>Véhicule:</strong> ${receipt.vehicleName}</p>
                <p><strong>Date:</strong> ${new Date(receipt.createdAt).toLocaleDateString('fr-FR')}</p>
                <p><strong>Passagers:</strong> ${receipt.passengers}</p>
                <p><strong>Durée:</strong> ${receipt.duration} heures</p>
                <p><strong>Destination:</strong> ${receipt.address}</p>
                <p><strong>Objectif:</strong> ${receipt.objective}</p>
            </div>
        </div>
    `).join('');
}

// Fonction pour afficher le panel admin
function showAdminPanel() {
    document.getElementById('adminPanel').style.display = 'block';
    document.getElementById('clientInterface').style.display = 'none';
    document.getElementById('adminInterface').style.display = 'none';
    document.getElementById('bookingSection').style.display = 'none';
    document.getElementById('receiptsSection').style.display = 'none';
    document.getElementById('backToMainBtn').style.display = 'inline-block';
    authManager.loadAdminRequests();
}

// Fonction pour revenir à l'interface principale
function showMainInterface() {
    document.getElementById('receiptsSection').style.display = 'none';
    document.getElementById('adminPanel').style.display = 'none';
    document.getElementById('bookingSection').style.display = 'none';
    document.getElementById('backToMainBtn').style.display = 'none';
    
    if (authManager.currentUser.role === 'admin') {
        authManager.showAdminInterface();
    } else {
        authManager.showClientInterface();
    }
}

// Fonction pour filtrer les transports clients
function filterClientTransports() {
    const searchTerm = document.getElementById('clientSearchInput').value;
    const category = document.getElementById('clientFilterCategory').value;
    const ville = document.getElementById('clientFilterVille').value;
    
    const allTransports = [];
    const users = authManager.getUsers();
    
    users.forEach(user => {
        const userTransports = JSON.parse(localStorage.getItem(`transports_${user.id}`) || '[]');
        allTransports.push(...userTransports.filter(t => t.disponible !== false));
    });
    
    const filteredTransports = allTransports.filter(transport => {
        const matchesSearch = !searchTerm || 
            transport.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            transport.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (transport.description && transport.description.toLowerCase().includes(searchTerm.toLowerCase()));

        const matchesCategory = !category || transport.category === category;
        const matchesVille = !ville || transport.ville === ville;

        return matchesSearch && matchesCategory && matchesVille;
    });
    
    authManager.renderClientTransports(filteredTransports);
}

// Fonction pour filtrer les reçus
function filterReceipts() {
    const searchTerm = document.getElementById('receiptsSearchInput').value;
    const status = document.getElementById('receiptsStatusFilter').value;
    
    const userReceipts = reservationManager.getReservationsByUser(authManager.currentUser.id);
    
    const filteredReceipts = userReceipts.filter(receipt => {
        const matchesSearch = !searchTerm || 
            receipt.vehicleName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            receipt.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (receipt.objective && receipt.objective.toLowerCase().includes(searchTerm.toLowerCase()));

        const matchesStatus = !status || receipt.status === status;

        return matchesSearch && matchesStatus;
    });
    
    renderUserReceipts(filteredReceipts);
}

// ==================== DONNÉES INITIALES (OPTIONNEL) ====================

// Fonction pour ajouter des données de démonstration - Adaptées au Burundi
function addSampleData() {
    // Charger les transports existants
    const savedTransports = localStorage.getItem('transports_admin');
    if (!savedTransports || JSON.parse(savedTransports).length === 0) {
        const sampleTransports = [
            {
                name: 'Toyota Land Cruiser V8',
                category: 'vehicule',
                type: '4x4',
                description: 'Véhicule tout-terrain idéal pour les déplacements à Bujumbura et dans les provinces. Capacité de 7 personnes.',
                disponible: true,
                capacite: 7,
                ville: 'Bujumbura',
                prixJour: 150000
            },
            {
                name: 'Minibus Toyota Hiace',
                category: 'vehicule',
                type: 'Minibus',
                description: 'Minibus confortable pour les groupes. Parfait pour les trajets Bujumbura-Gitega ou Bujumbura-Ngozi.',
                disponible: true,
                capacite: 14,
                ville: 'Bujumbura',
                prixJour: 200000
            },
            {
                name: 'Ferry Lac Tanganyika',
                category: 'maritime',
                type: 'Ferry',
                description: 'Traversée du Lac Tanganyika. Service régulier entre Bujumbura et les localités côtières.',
                disponible: true,
                capacite: 50,
                ville: 'Bujumbura',
                prixTrajet: 10000
            },
            {
                name: 'Suzuki Vitara',
                category: 'vehicule',
                type: 'SUV',
                description: 'SUV compact et économique pour les déplacements en ville et périphérie. Capacité de 5 personnes.',
                disponible: true,
                capacite: 5,
                ville: 'Gitega',
                prixJour: 80000
            },
            {
                name: 'Bateau rapide Tanganyika Express',
                category: 'maritime',
                type: 'Bateau rapide',
                description: 'Service de bateau rapide sur le Lac Tanganyika. Idéal pour les trajets urgents.',
                disponible: true,
                capacite: 20,
                ville: 'Rumonge',
                prixTrajet: 25000
            }
        ];

        // Simuler l'ajout par l'admin
        const adminUser = authManager.getUsers().find(u => u.role === 'admin');
        if (adminUser) {
            const oldUser = authManager.currentUser;
            authManager.currentUser = adminUser;
            
            sampleTransports.forEach(transport => {
                transportManager.addTransport(transport);
            });
            
            authManager.currentUser = oldUser;
        }
    }
}

// Ajouter des données de démonstration au premier chargement
addSampleData();

// ==================== NOUVELLES FONCTIONNALITÉS ====================

// Charger les réservations existantes
reservationManager.loadReservations();

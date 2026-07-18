/**
 * KUOZ BURGER - ADMIN DASHBOARD JAVASCRIPT
 */

// ============================================
// STATE
// ============================================
const AdminState = {
    currentTab: 'overview',
    products: [],
    categories: [
        { slug: 'burger', name_ar: 'بركر', name_en: 'Burger', icon: '🍔' },
        { slug: 'pizza', name_ar: 'بيتزا', name_en: 'Pizza', icon: '🍕' },
        { slug: 'sandwich', name_ar: 'ساندويش', name_en: 'Sandwich', icon: '🥪' },
        { slug: 'rizo', name_ar: 'ريزو', name_en: 'Rizo', icon: '🍚' },
        { slug: 'zinger', name_ar: 'زنكر', name_en: 'Zinger', icon: '🍗' },
        { slug: 'saj', name_ar: 'صاج', name_en: 'Saj', icon: '🌯' },
        { slug: 'drinks', name_ar: 'مشروبات', name_en: 'Drinks', icon: '🥤' }
    ],
    editingProduct: null
};

// ============================================
// DOM ELEMENTS
// ============================================
const AdminDOM = {
    loginScreen: document.getElementById('login-screen'),
    adminDashboard: document.getElementById('admin-dashboard'),
    loginForm: document.getElementById('login-form'),
    loginEmail: document.getElementById('login-email'),
    loginPassword: document.getElementById('login-password'),
    btnLogout: document.getElementById('btn-logout'),
    adminName: document.getElementById('admin-name'),
    navItems: document.querySelectorAll('.nav-item'),
    tabContents: document.querySelectorAll('.tab-content'),
    pageTitle: document.getElementById('page-title'),

    // Stats
    statProducts: document.getElementById('stat-products'),
    statOffers: document.getElementById('stat-offers'),
    categoryDistribution: document.getElementById('category-distribution'),
    recentProducts: document.getElementById('recent-products'),

    // Products
    adminSearch: document.getElementById('admin-search'),
    btnAddProduct: document.getElementById('btn-add-product'),
    adminProductsTbody: document.getElementById('admin-products-tbody'),

    // Categories
    adminCategoriesGrid: document.getElementById('admin-categories-grid'),

    // Offers
    btnAddOffer: document.getElementById('btn-add-offer'),
    adminOffersList: document.getElementById('admin-offers-list'),

    // Modal
    adminModalOverlay: document.getElementById('admin-modal-overlay'),
    productModalAdmin: document.getElementById('product-modal-admin'),
    adminModalClose: document.getElementById('admin-modal-close'),
    modalTitle: document.getElementById('modal-title'),
    productForm: document.getElementById('product-form'),
    productId: document.getElementById('product-id'),
    productNameAr: document.getElementById('product-name-ar'),
    productNameEn: document.getElementById('product-name-en'),
    productDesc: document.getElementById('product-desc'),
    productCategory: document.getElementById('product-category'),
    productPrice: document.getElementById('product-price'),
    productIngredients: document.getElementById('product-ingredients'),
    productOffer: document.getElementById('product-offer'),
    productActive: document.getElementById('product-active'),
    btnCancelProduct: document.getElementById('btn-cancel-product'),
    imageUploadArea: document.getElementById('image-upload-area'),
    productImage: document.getElementById('product-image'),
    imagePreview: document.getElementById('image-preview'),

    // Toast
    adminToastContainer: document.getElementById('admin-toast-container')
};

// ============================================
// INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    initAdmin();
});

function initAdmin() {
    // Check session
    const session = checkAdminSession();
    if (session) {
        showDashboard(session);
    }

    // Setup listeners
    setupAdminListeners();
}

function setupAdminListeners() {
    // Login
    AdminDOM.loginForm.addEventListener('submit', handleLogin);

    // Logout
    AdminDOM.btnLogout.addEventListener('click', handleLogout);

    // Navigation
    AdminDOM.navItems.forEach(item => {
        item.addEventListener('click', () => switchTab(item.dataset.tab));
    });

    // Add product
    AdminDOM.btnAddProduct.addEventListener('click', () => openProductModal());
    AdminDOM.btnAddOffer.addEventListener('click', () => openProductModal(null, true));

    // Modal
    AdminDOM.adminModalClose.addEventListener('click', closeAdminModal);
    AdminDOM.adminModalOverlay.addEventListener('click', closeAdminModal);
    AdminDOM.btnCancelProduct.addEventListener('click', closeAdminModal);

    // Product form
    AdminDOM.productForm.addEventListener('submit', handleProductSubmit);

    // Image upload
    AdminDOM.imageUploadArea.addEventListener('click', () => AdminDOM.productImage.click());
    AdminDOM.imageUploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        AdminDOM.imageUploadArea.style.borderColor = 'var(--color-red)';
    });
    AdminDOM.imageUploadArea.addEventListener('dragleave', () => {
        AdminDOM.imageUploadArea.style.borderColor = '';
    });
    AdminDOM.imageUploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        AdminDOM.imageUploadArea.style.borderColor = '';
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
            handleImageSelect(file);
        }
    });
    AdminDOM.productImage.addEventListener('change', (e) => {
        if (e.target.files[0]) {
            handleImageSelect(e.target.files[0]);
        }
    });

    // Search
    AdminDOM.adminSearch.addEventListener('input', debounce((e) => {
        renderProductsTable(e.target.value);
    }, 300));

    // Keyboard
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeAdminModal();
    });
}

// ============================================
// AUTHENTICATION
// ============================================
async function handleLogin(e) {
    e.preventDefault();

    const email = AdminDOM.loginEmail.value;
    const password = AdminDOM.loginPassword.value;

    // Demo login (replace with actual Supabase auth)
    if (email === 'admin@kuoz.com' && password === 'admin123') {
        const user = { id: '1', email, name: 'Admin', role: 'admin' };
        sessionStorage.setItem('kuoz_admin', JSON.stringify(user));
        showDashboard(user);
        showAdminToast('تم تسجيل الدخول بنجاح', 'success');
    } else {
        showAdminToast('بيانات الدخول غير صحيحة', 'error');
    }
}

function showDashboard(user) {
    AdminDOM.loginScreen.style.display = 'none';
    AdminDOM.adminDashboard.style.display = 'grid';
    AdminDOM.adminName.textContent = user.name || 'Admin';

    // Load data
    loadAdminData();
}

function handleLogout() {
    adminLogout();
    AdminDOM.loginScreen.style.display = 'flex';
    AdminDOM.adminDashboard.style.display = 'none';
    AdminDOM.loginForm.reset();
    showAdminToast('تم تسجيل الخروج', 'info');
}

// ============================================
// LOAD DATA
// ============================================
async function loadAdminData() {
    // Load from localStorage or use defaults
    const saved = localStorage.getItem('kuoz_admin_products');
    if (saved) {
        AdminState.products = JSON.parse(saved);
    } else {
        // Load from main app defaults
        AdminState.products = getDefaultProducts();
        saveProducts();
    }

    updateStats();
    renderProductsTable();
    renderCategories();
    renderOffers();
    renderDistribution();
    renderRecentProducts();
}

function getDefaultProducts() {
    // Same as in script.js
    return [
        { id: 'b1', category: 'burger', name_ar: 'بركر لحم', name_en: 'Beef Burger', description: 'بركر لحم بقري طازج مع خبز طري وصلصة خاصة', ingredients: ['لحم بقري', 'خبز بركر', 'خس', 'طماطم', 'صلصة خاصة'], price: 2000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'b2', category: 'burger', name_ar: 'بركر لحم بالجبنة', name_en: 'Cheese Beef Burger', description: 'بركر لحم بقري مع جبنة شيدر ذائبة', ingredients: ['لحم بقري', 'جبنة شيدر', 'خبز بركر', 'خس', 'طماطم'], price: 2500, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'b3', category: 'burger', name_ar: 'بركر لحم دبل', name_en: 'Double Beef Burger', description: 'بركر مزدوج اللحم للجوع الكبير', ingredients: ['لحم بقري مزدوج', 'خبز بركر', 'جبنة', 'خس', 'طماطم', 'صلصة'], price: 2500, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'b4', category: 'burger', name_ar: 'بركر لحم دبل بالجبنة', name_en: 'Double Cheese Beef Burger', description: 'بركر مزدوج اللحم مع جبنة مزدوجة', ingredients: ['لحم بقري مزدوج', 'جبنة مزدوجة', 'خبز بركر', 'خس', 'بصل'], price: 3000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'b5', category: 'burger', name_ar: 'بركر دجاج', name_en: 'Chicken Burger', description: 'بركر دجاج مقلي مقرمش', ingredients: ['دجاج مقلي', 'خبز بركر', 'خس', 'مايونيز'], price: 1500, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'b6', category: 'burger', name_ar: 'بركر دجاج بالجبنة', name_en: 'Cheese Chicken Burger', description: 'بركر دجاج مع جبنة ذائبة', ingredients: ['دجاج مقلي', 'جبنة', 'خبز بركر', 'خس', 'صلصة'], price: 2000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'b7', category: 'burger', name_ar: 'بركر دجاج دبل', name_en: 'Double Chicken Burger', description: 'بركر دجاج مزدوج', ingredients: ['دجاج مزدوج', 'خبز بركر', 'خس', 'مايونيز', 'صلصة'], price: 2000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'b8', category: 'burger', name_ar: 'بركر دجاج دبل بالجبنة', name_en: 'Double Cheese Chicken Burger', description: 'بركر دجاج مزدوج مع جبنة', ingredients: ['دجاج مزدوج', 'جبنة', 'خبز بركر', 'خس', 'طماطم'], price: 2500, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'p1', category: 'pizza', name_ar: 'بيتزا دجاج', name_en: 'Chicken Pizza', description: 'بيتزا بالدجاج والجبنة', ingredients: ['عجينة بيتزا', 'دجاج', 'جبنة موزاريلا', 'صلصة بيتزا'], price: 5000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'p2', category: 'pizza', name_ar: 'بيتزا لحم', name_en: 'Beef Pizza', description: 'بيتزا باللحم البقري', ingredients: ['عجينة بيتزا', 'لحم بقري', 'جبنة موزاريلا', 'صلصة'], price: 6000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'p3', category: 'pizza', name_ar: 'بيتزا ببروني', name_en: 'Pepperoni Pizza', description: 'بيتزا بالببروني الإيطالي', ingredients: ['عجينة بيتزا', 'ببروني', 'جبنة موزاريلا', 'صلصة'], price: 6000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'p4', category: 'pizza', name_ar: 'بيتزا خضار', name_en: 'Vegetable Pizza', description: 'بيتزا نباتية بالخضار الطازج', ingredients: ['عجينة بيتزا', 'فلفل', 'طماطم', 'زيتون', 'جبنة', 'فطر'], price: 4000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'p5', category: 'pizza', name_ar: 'بيتزا ماركريتا', name_en: 'Margherita Pizza', description: 'بيتزا ماركريتا الكلاسيكية', ingredients: ['عجينة بيتزا', 'جبنة موزاريلا', 'طماطم', 'ريحان', 'صلصة'], price: 4000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 's1', category: 'sandwich', name_ar: 'زنكر دجاج', name_en: 'Zinger Chicken', description: 'ساندويش زنكر دجاج مقرمش', ingredients: ['دجاج زنكر', 'خبز طري', 'خس', 'مايونيز حار'], price: 3000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 's2', category: 'sandwich', name_ar: 'زنكر بالجبنة', name_en: 'Zinger with Cheese', description: 'ساندويش زنكر مع جبنة', ingredients: ['دجاج زنكر', 'جبنة', 'خبز طري', 'خس', 'صلصة'], price: 3500, image: '', badge: '', is_offer: false, is_active: true },
        { id: 's3', category: 'sandwich', name_ar: 'فيلر', name_en: 'Fillet', description: 'ساندويش فيليه دجاج', ingredients: ['فيليه دجاج', 'خبز طري', 'خس', 'طماطم', 'مايونيز'], price: 3000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 's4', category: 'sandwich', name_ar: 'فيلر بالجبنة', name_en: 'Fillet with Cheese', description: 'ساندويش فيليه مع جبنة', ingredients: ['فيليه دجاج', 'جبنة', 'خبز طري', 'خس', 'صلصة'], price: 3500, image: '', badge: '', is_offer: false, is_active: true },
        { id: 's5', category: 'sandwich', name_ar: 'سكالوب', name_en: 'Scallop', description: 'ساندويش سكالوب دجاج', ingredients: ['سكالوب دجاج', 'خبز طري', 'خس', 'مايونيز'], price: 2500, image: '', badge: '', is_offer: false, is_active: true },
        { id: 's6', category: 'sandwich', name_ar: 'سكالوب بالجبنة', name_en: 'Scallop with Cheese', description: 'ساندويش سكالوب مع جبنة', ingredients: ['سكالوب دجاج', 'جبنة', 'خبز طري', 'خس', 'صلصة'], price: 3000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 's7', category: 'sandwich', name_ar: 'ناكيت', name_en: 'Nuggets', description: 'ساندويش ناجتس دجاج', ingredients: ['ناجتس دجاج', 'خبز طري', 'خس', 'كاتشب'], price: 2500, image: '', badge: '', is_offer: false, is_active: true },
        { id: 's8', category: 'sandwich', name_ar: 'ناكيت بالجبنة', name_en: 'Nuggets with Cheese', description: 'ساندويش ناجتس مع جبنة', ingredients: ['ناجتس دجاج', 'جبنة', 'خبز طري', 'خس', 'صلصة'], price: 3000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 's9', category: 'sandwich', name_ar: 'فاهيتا دجاج', name_en: 'Chicken Fajita', description: 'ساندويش فاهيتا دجاج', ingredients: ['دجاج فاهيتا', 'فلفل', 'بصل', 'خبز طري', 'صلصة'], price: 3000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 's10', category: 'sandwich', name_ar: 'فلاديفيا', name_en: 'Philly Steak', description: 'ساندويش فلاديفيا ستيك', ingredients: ['لحم ستيك', 'فلفل', 'بصل', 'جبنة', 'خبز طري'], price: 3500, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'r1', category: 'rizo', name_ar: 'ريزو كبير كالاسك', name_en: 'Large Classic Rizo', description: 'ريزو كلاسيكي كبير', ingredients: ['أرز', 'دجاج', 'خضار', 'بهارات'], price: 5000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'r2', category: 'rizo', name_ar: 'ريزو كبير سبايسي', name_en: 'Large Spicy Rizo', description: 'ريزو حار كبير', ingredients: ['أرز', 'دجاج حار', 'خضار', 'بهارات حارة'], price: 5000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'r3', category: 'rizo', name_ar: 'ريزو كبير مدخن', name_en: 'Large Smoked Rizo', description: 'ريزو مدخن كبير', ingredients: ['أرز', 'دجاج مدخن', 'خضار', 'بهارات'], price: 5000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'r4', category: 'rizo', name_ar: 'ريزو كبير اعشاب', name_en: 'Large Herbs Rizo', description: 'ريزو بالأعشاب كبير', ingredients: ['أرز', 'دجاج', 'أعشاب', 'خضار'], price: 6000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'r5', category: 'rizo', name_ar: 'ريزو صغير كالاسك', name_en: 'Small Classic Rizo', description: 'ريزو كلاسيكي صغير', ingredients: ['أرز', 'دجاج', 'خضار'], price: 4000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'r6', category: 'rizo', name_ar: 'ريزو صغير سبايسي', name_en: 'Small Spicy Rizo', description: 'ريزو حار صغير', ingredients: ['أرز', 'دجاج حار', 'خضار'], price: 4000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'r7', category: 'rizo', name_ar: 'ريزو صغير مدخن', name_en: 'Small Smoked Rizo', description: 'ريزو مدخن صغير', ingredients: ['أرز', 'دجاج مدخن', 'خضار'], price: 4000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'r8', category: 'rizo', name_ar: 'ريزو صغير اعشاب', name_en: 'Small Herbs Rizo', description: 'ريزو بالأعشاب صغير', ingredients: ['أرز', 'دجاج', 'أعشاب'], price: 4000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'r9', category: 'rizo', name_ar: 'ريزو صغير بالجبنة', name_en: 'Small Cheese Rizo', description: 'ريزو صغير مع جبنة', ingredients: ['أرز', 'دجاج', 'جبنة', 'خضار'], price: 5000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'z1', category: 'zinger', name_ar: 'صاج ايطالي لحم', name_en: 'Italian Beef Saj', description: 'صاج إيطالي باللحم', ingredients: ['لحم', 'خبز صاج', 'خضار', 'صلصة إيطالية'], price: 6000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'z2', category: 'zinger', name_ar: 'صاج ايطالي دجاج', name_en: 'Italian Chicken Saj', description: 'صاج إيطالي بالدجاج', ingredients: ['دجاج', 'خبز صاج', 'خضار', 'صلصة إيطالية'], price: 5000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'z3', category: 'zinger', name_ar: 'صاج تيوسير', name_en: 'Tawook Saj', description: 'صاج تاووق مشوي', ingredients: ['دجاج تاووق', 'خبز صاج', 'ثومية', 'خضار'], price: 3000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'z4', category: 'zinger', name_ar: 'صاج تيوسير بالجبنة', name_en: 'Tawook Cheese Saj', description: 'صاج تاووق مع جبنة', ingredients: ['دجاج تاووق', 'جبنة', 'خبز صاج', 'ثومية'], price: 3500, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'sa1', category: 'saj', name_ar: 'صاج لحم', name_en: 'Beef Saj', description: 'صاج باللحم البقري', ingredients: ['لحم بقري', 'خبز صاج', 'خضار', 'صلصة'], price: 4000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'sa2', category: 'saj', name_ar: 'صاج دجاج', name_en: 'Chicken Saj', description: 'صاج بالدجاج المشوي', ingredients: ['دجاج مشوي', 'خبز صاج', 'خضار', 'ثومية'], price: 3500, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'd1', category: 'drinks', name_ar: 'كوكاكولا', name_en: 'Coca Cola', description: 'مشروب غازي منعش', ingredients: [], price: 1000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'd2', category: 'drinks', name_ar: 'فانتا', name_en: 'Fanta', description: 'مشروب غازي برتقالي', ingredients: [], price: 1000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'd3', category: 'drinks', name_ar: 'سفن اب', name_en: '7UP', description: 'مشروب غازي ليمون', ingredients: [], price: 1000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'd4', category: 'drinks', name_ar: 'ماء', name_en: 'Water', description: 'ماء معدني', ingredients: [], price: 500, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'd5', category: 'drinks', name_ar: 'مشروب غازي', name_en: 'Soft Drink', description: 'مشروب غازي', ingredients: [], price: 1000, image: '', badge: '', is_offer: false, is_active: true },
        { id: 'd6', category: 'drinks', name_ar: 'بيبسي', name_en: 'Pepsi', description: 'مشروب غازي بيبسي', ingredients: [], price: 1000, image: '', badge: '', is_offer: false, is_active: true }
    ];
}

function saveProducts() {
    localStorage.setItem('kuoz_admin_products', JSON.stringify(AdminState.products));
}

// ============================================
// STATS
// ============================================
function updateStats() {
    const activeProducts = AdminState.products.filter(p => p.is_active);
    const offers = AdminState.products.filter(p => p.is_offer && p.is_active);

    AdminDOM.statProducts.textContent = activeProducts.length;
    AdminDOM.statOffers.textContent = offers.length;
}

function renderDistribution() {
    const counts = {};
    AdminState.categories.forEach(c => counts[c.slug] = 0);
    AdminState.products.filter(p => p.is_active).forEach(p => {
        if (counts[p.category] !== undefined) counts[p.category]++;
    });

    const maxCount = Math.max(...Object.values(counts), 1);

    AdminDOM.categoryDistribution.innerHTML = AdminState.categories.map(cat => {
        const count = counts[cat.slug] || 0;
        const percentage = (count / maxCount) * 100;
        return `
            <div class="dist-item">
                <span class="dist-label">${cat.name_ar}</span>
                <div class="dist-bar">
                    <div class="dist-fill" style="width: ${percentage}%"></div>
                </div>
                <span class="dist-count">${count}</span>
            </div>
        `;
    }).join('');
}

function renderRecentProducts() {
    const recent = [...AdminState.products]
        .filter(p => p.is_active)
        .slice(0, 5);

    AdminDOM.recentProducts.innerHTML = recent.map(p => {
        const cat = AdminState.categories.find(c => c.slug === p.category);
        return `
            <div class="recent-item">
                <img class="recent-img" src="${p.image || getCategoryImage(p.category)}" alt="${p.name_ar}" onerror="this.src='${getCategoryImage(p.category)}'">
                <div class="recent-info">
                    <span class="recent-name">${p.name_ar}</span>
                    <span class="recent-category">${cat ? cat.name_ar : p.category}</span>
                </div>
                <span class="recent-price">${p.price.toLocaleString()} د.ع</span>
            </div>
        `;
    }).join('');
}

function getCategoryImage(category) {
    const images = {
        burger: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=100&h=100&fit=crop',
        pizza: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=100&h=100&fit=crop',
        sandwich: 'https://images.unsplash.com/photo-1554433607-66b5efe9d304?w=100&h=100&fit=crop',
        rizo: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=100&h=100&fit=crop',
        zinger: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=100&h=100&fit=crop',
        saj: 'https://images.unsplash.com/photo-1561651823-34a0658ebc9d?w=100&h=100&fit=crop',
        drinks: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=100&h=100&fit=crop'
    };
    return images[category] || images.burger;
}

// ============================================
// TAB SWITCHING
// ============================================
function switchTab(tab) {
    AdminState.currentTab = tab;

    // Update nav
    AdminDOM.navItems.forEach(item => {
        item.classList.toggle('active', item.dataset.tab === tab);
    });

    // Update content
    AdminDOM.tabContents.forEach(content => {
        content.classList.toggle('active', content.id === `tab-${tab}`);
    });

    // Update title
    const titles = {
        overview: 'نظرة عامة',
        products: 'المنتجات',
        categories: 'التصنيفات',
        offers: 'العروض',
        appearance: 'المظهر',
        settings: 'الإعدادات'
    };
    AdminDOM.pageTitle.textContent = titles[tab] || 'نظرة عامة';
}

// ============================================
// PRODUCTS TABLE
// ============================================
function renderProductsTable(search = '') {
    let filtered = AdminState.products;

    if (search) {
        const q = search.toLowerCase();
        filtered = filtered.filter(p => 
            p.name_ar.includes(q) ||
            p.name_en.toLowerCase().includes(q)
        );
    }

    const categoryNames = {
        burger: 'بركر', pizza: 'بيتزا', sandwich: 'ساندويش',
        rizo: 'ريزو', zinger: 'زنكر', saj: 'صاج', drinks: 'مشروبات'
    };

    AdminDOM.adminProductsTbody.innerHTML = filtered.map(p => `
        <tr>
            <td>
                <div class="product-cell">
                    <img src="${p.image || getCategoryImage(p.category)}" alt="${p.name_ar}" onerror="this.src='${getCategoryImage(p.category)}'">
                    <div class="product-cell-info">
                        <span class="product-cell-name">${p.name_ar}</span>
                        <span class="product-cell-en">${p.name_en}</span>
                    </div>
                </div>
            </td>
            <td><span class="category-badge">${categoryNames[p.category] || p.category}</span></td>
            <td class="price-cell">${p.price.toLocaleString()} د.ع</td>
            <td><span class="status-badge ${p.is_active ? 'active' : 'inactive'}">${p.is_active ? 'نشط' : 'معطل'}</span></td>
            <td><span class="offer-badge ${p.is_offer ? 'yes' : 'no'}">${p.is_offer ? 'نعم' : 'لا'}</span></td>
            <td>
                <div class="action-btns">
                    <button class="btn-action" onclick="editProduct('${p.id}')" title="تعديل">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                        </svg>
                    </button>
                    <button class="btn-action delete" onclick="deleteProduct('${p.id}')" title="حذف">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="3 6 5 6 21 6"/>
                            <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                        </svg>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

// ============================================
// CATEGORIES
// ============================================
function renderCategories() {
    AdminDOM.adminCategoriesGrid.innerHTML = AdminState.categories.map(cat => {
        const count = AdminState.products.filter(p => p.category === cat.slug && p.is_active).length;
        return `
            <div class="category-card">
                <div class="category-icon">${cat.icon}</div>
                <h4 class="category-name">${cat.name_ar}</h4>
                <p class="category-name-en">${cat.name_en}</p>
                <p style="font-size: 0.8rem; color: var(--color-gray); margin-top: 8px;">${count} منتج</p>
            </div>
        `;
    }).join('');
}

// ============================================
// OFFERS
// ============================================
function renderOffers() {
    const offers = AdminState.products.filter(p => p.is_offer && p.is_active);

    if (offers.length === 0) {
        AdminDOM.adminOffersList.innerHTML = `
            <div style="text-align: center; padding: 40px; color: var(--color-gray);">
                <p>لا توجد عروض نشطة حالياً</p>
            </div>
        `;
        return;
    }

    AdminDOM.adminOffersList.innerHTML = offers.map(p => `
        <div class="offer-item">
            <img src="${p.image || getCategoryImage(p.category)}" alt="${p.name_ar}" onerror="this.src='${getCategoryImage(p.category)}'">
            <div class="offer-info">
                <div class="offer-name">${p.name_ar}</div>
                <div class="offer-price">${p.price.toLocaleString()} د.ع</div>
            </div>
            <div class="action-btns">
                <button class="btn-action" onclick="editProduct('${p.id}')">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                        <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                </button>
            </div>
        </div>
    `).join('');
}

// ============================================
// PRODUCT MODAL
// ============================================
function openProductModal(productId = null, isOffer = false) {
    AdminState.editingProduct = productId;

    if (productId) {
        const product = AdminState.products.find(p => p.id === productId);
        if (!product) return;

        AdminDOM.modalTitle.textContent = 'تعديل منتج';
        AdminDOM.productId.value = product.id;
        AdminDOM.productNameAr.value = product.name_ar;
        AdminDOM.productNameEn.value = product.name_en;
        AdminDOM.productDesc.value = product.description || '';
        AdminDOM.productCategory.value = product.category;
        AdminDOM.productPrice.value = product.price;
        AdminDOM.productIngredients.value = product.ingredients ? product.ingredients.join(', ') : '';
        AdminDOM.productOffer.checked = product.is_offer;
        AdminDOM.productActive.checked = product.is_active;
    } else {
        AdminDOM.modalTitle.textContent = 'إضافة منتج';
        AdminDOM.productForm.reset();
        AdminDOM.productId.value = '';
        AdminDOM.productOffer.checked = isOffer;
        AdminDOM.productActive.checked = true;
    }

    // Reset image
    AdminDOM.imagePreview.style.display = 'none';
    AdminDOM.imagePreview.src = '';

    AdminDOM.adminModalOverlay.classList.add('active');
    AdminDOM.productModalAdmin.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeAdminModal() {
    AdminDOM.adminModalOverlay.classList.remove('active');
    AdminDOM.productModalAdmin.classList.remove('active');
    document.body.style.overflow = '';
    AdminState.editingProduct = null;
}

function handleImageSelect(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
        AdminDOM.imagePreview.src = e.target.result;
        AdminDOM.imagePreview.style.display = 'block';
    };
    reader.readAsDataURL(file);
}

async function handleProductSubmit(e) {
    e.preventDefault();

    const productData = {
        id: AdminDOM.productId.value || 'p' + Date.now(),
        name_ar: AdminDOM.productNameAr.value,
        name_en: AdminDOM.productNameEn.value,
        description: AdminDOM.productDesc.value,
        category: AdminDOM.productCategory.value,
        price: parseInt(AdminDOM.productPrice.value),
        ingredients: AdminDOM.productIngredients.value.split(',').map(i => i.trim()).filter(i => i),
        image: AdminDOM.imagePreview.src && AdminDOM.imagePreview.style.display !== 'none' ? AdminDOM.imagePreview.src : '',
        badge: '',
        is_offer: AdminDOM.productOffer.checked,
        is_active: AdminDOM.productActive.checked
    };

    if (AdminState.editingProduct) {
        // Update existing
        const index = AdminState.products.findIndex(p => p.id === AdminState.editingProduct);
        if (index !== -1) {
            AdminState.products[index] = { ...AdminState.products[index], ...productData };
        }
        showAdminToast('تم تحديث المنتج بنجاح', 'success');
    } else {
        // Add new
        AdminState.products.push(productData);
        showAdminToast('تم إضافة المنتج بنجاح', 'success');
    }

    saveProducts();
    closeAdminModal();

    // Refresh all views
    updateStats();
    renderProductsTable();
    renderOffers();
    renderDistribution();
    renderRecentProducts();
}

function editProduct(productId) {
    openProductModal(productId);
}

function deleteProduct(productId) {
    if (!confirm('هل أنت متأكد من حذف هذا المنتج؟')) return;

    AdminState.products = AdminState.products.filter(p => p.id !== productId);
    saveProducts();

    updateStats();
    renderProductsTable();
    renderOffers();
    renderDistribution();
    renderRecentProducts();

    showAdminToast('تم حذف المنتج', 'info');
}

// ============================================
// TOAST
// ============================================
function showAdminToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `admin-toast ${type}`;

    const icons = {
        success: '✓',
        error: '✕',
        info: 'ℹ'
    };

    toast.innerHTML = `<span style="font-weight: 700;">${icons[type]}</span> ${message}`;
    AdminDOM.adminToastContainer.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('removing');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ============================================
// DEBOUNCE
// ============================================
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

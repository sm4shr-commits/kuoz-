/**
 * KUOZ BURGER - MAIN JAVASCRIPT
 * Restaurant Digital Menu Application
 * Vanilla JS + Supabase
 */

// ============================================
// STATE MANAGEMENT
// ============================================
const AppState = {
    products: [],
    categories: ['burger', 'pizza', 'sandwich', 'rizo', 'zinger', 'saj', 'drinks'],
    cart: JSON.parse(localStorage.getItem('kuoz_cart')) || [],
    currentCategory: 'all',
    searchQuery: '',
    searchFilter: 'all',
    isLoading: true,
    offers: []
};

// ============================================
// DOM ELEMENTS
// ============================================
const DOM = {
    loadingScreen: document.getElementById('loading-screen'),
    mainHeader: document.getElementById('main-header'),
    searchToggle: document.getElementById('search-toggle'),
    searchBar: document.getElementById('search-bar'),
    searchInput: document.getElementById('search-input'),
    searchClose: document.getElementById('search-close'),
    filterChips: document.querySelectorAll('.filter-chip'),
    cartToggle: document.getElementById('cart-toggle'),
    cartCount: document.getElementById('cart-count'),
    cartOverlay: document.getElementById('cart-overlay'),
    cartSidebar: document.getElementById('cart-sidebar'),
    cartClose: document.getElementById('cart-close'),
    cartItems: document.getElementById('cart-items'),
    cartEmpty: document.getElementById('cart-empty'),
    cartFooter: document.getElementById('cart-footer'),
    cartTotal: document.getElementById('cart-total'),
    btnClear: document.getElementById('btn-clear'),
    btnOrder: document.getElementById('btn-order'),
    productsGrid: document.getElementById('products-grid'),
    productsTitle: document.getElementById('products-title'),
    productsCount: document.getElementById('products-count'),
    categoriesNav: document.getElementById('categories-nav'),
    categoryBtns: document.querySelectorAll('.category-btn'),
    offersSection: document.getElementById('offers-section'),
    offersGrid: document.getElementById('offers-grid'),
    modalOverlay: document.getElementById('modal-overlay'),
    productModal: document.getElementById('product-modal'),
    modalClose: document.getElementById('modal-close'),
    modalContent: document.getElementById('modal-content'),
    toastContainer: document.getElementById('toast-container'),
    heroParticles: document.getElementById('hero-particles')
};

// ============================================
// INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

async function initApp() {
    // Create hero particles
    createParticles();

    // Setup event listeners
    setupEventListeners();

    // Load products
    await loadProducts();

    // Hide loading screen
    setTimeout(() => {
        DOM.loadingScreen.classList.add('hidden');
        AppState.isLoading = false;
    }, 2000);

    // Update cart UI
    updateCartUI();
}

// ============================================
// PARTICLES
// ============================================
function createParticles() {
    for (let i = 0; i < 20; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.animationDuration = (Math.random() * 10 + 10) + 's';
        particle.style.animationDelay = Math.random() * 10 + 's';
        particle.style.width = (Math.random() * 4 + 2) + 'px';
        particle.style.height = particle.style.width;
        DOM.heroParticles.appendChild(particle);
    }
}

// ============================================
// EVENT LISTENERS
// ============================================
function setupEventListeners() {
    // Header scroll
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            DOM.mainHeader.classList.add('scrolled');
        } else {
            DOM.mainHeader.classList.remove('scrolled');
        }
    });

    // Search toggle
    DOM.searchToggle.addEventListener('click', () => {
        DOM.searchBar.classList.toggle('active');
        if (DOM.searchBar.classList.contains('active')) {
            DOM.searchInput.focus();
        }
    });

    DOM.searchClose.addEventListener('click', () => {
        DOM.searchBar.classList.remove('active');
        DOM.searchInput.value = '';
        AppState.searchQuery = '';
        renderProducts();
    });

    // Search input
    DOM.searchInput.addEventListener('input', debounce((e) => {
        AppState.searchQuery = e.target.value.trim().toLowerCase();
        renderProducts();
    }, 300));

    // Filter chips
    DOM.filterChips.forEach(chip => {
        chip.addEventListener('click', () => {
            DOM.filterChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            AppState.searchFilter = chip.dataset.filter;
            renderProducts();
        });
    });

    // Cart toggle
    DOM.cartToggle.addEventListener('click', openCart);
    DOM.cartOverlay.addEventListener('click', closeCart);
    DOM.cartClose.addEventListener('click', closeCart);

    // Cart actions
    DOM.btnClear.addEventListener('click', clearCart);
    DOM.btnOrder.addEventListener('click', confirmOrder);

    // Category buttons
    DOM.categoryBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            DOM.categoryBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            AppState.currentCategory = btn.dataset.category;

            // Scroll to products
            DOM.productsGrid.scrollIntoView({ behavior: 'smooth', block: 'start' });

            renderProducts();
        });
    });

    // Modal
    DOM.modalOverlay.addEventListener('click', closeModal);
    DOM.modalClose.addEventListener('click', closeModal);

    // Keyboard
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeCart();
            closeModal();
        }
    });
}

// ============================================
// DEBOUNCE UTILITY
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

// ============================================
// LOAD PRODUCTS
// ============================================
async function loadProducts() {
    try {
        // Try to load from Supabase
        if (typeof supabase !== 'undefined' && supabaseClient) {
            const { data, error } = await supabaseClient
                .from('products')
                .select('*')
                .order('category', { ascending: true })
                .order('created_at', { ascending: false });

            if (error) throw error;

            if (data && data.length > 0) {
                AppState.products = data;
            } else {
                // Use default menu data
                AppState.products = getDefaultProducts();
            }
        } else {
            // Use default menu data
            AppState.products = getDefaultProducts();
        }

        // Load offers
        loadOffers();

        // Render
        renderProducts();
        renderOffers();

    } catch (error) {
        console.error('Error loading products:', error);
        AppState.products = getDefaultProducts();
        renderProducts();
        showToast('تم تحميل القائمة المحلية', 'info');
    }
}

// ============================================
// DEFAULT PRODUCTS (From Kuoz Burger Menu)
// ============================================
function getDefaultProducts() {
    return [
        // BURGER
        {
            id: 'b1', category: 'burger', name_ar: 'بركر لحم', name_en: 'Beef Burger',
            description: 'بركر لحم بقري طازج مع خبز طري وصلصة خاصة',
            ingredients: ['لحم بقري', 'خبز بركر', 'خس', 'طماطم', 'صلصة خاصة'],
            price: 2000, image: '', badge: '', is_offer: false
        },
        {
            id: 'b2', category: 'burger', name_ar: 'بركر لحم بالجبنة', name_en: 'Cheese Beef Burger',
            description: 'بركر لحم بقري مع جبنة شيدر ذائبة',
            ingredients: ['لحم بقري', 'جبنة شيدر', 'خبز بركر', 'خس', 'طماطم'],
            price: 2500, image: '', badge: '', is_offer: false
        },
        {
            id: 'b3', category: 'burger', name_ar: 'بركر لحم دبل', name_en: 'Double Beef Burger',
            description: 'بركر مزدوج اللحم للجوع الكبير',
            ingredients: ['لحم بقري مزدوج', 'خبز بركر', 'جبنة', 'خس', 'طماطم', 'صلصة'],
            price: 2500, image: '', badge: '', is_offer: false
        },
        {
            id: 'b4', category: 'burger', name_ar: 'بركر لحم دبل بالجبنة', name_en: 'Double Cheese Beef Burger',
            description: 'بركر مزدوج اللحم مع جبنة مزدوجة',
            ingredients: ['لحم بقري مزدوج', 'جبنة مزدوجة', 'خبز بركر', 'خس', 'بصل'],
            price: 3000, image: '', badge: '', is_offer: false
        },
        {
            id: 'b5', category: 'burger', name_ar: 'بركر دجاج', name_en: 'Chicken Burger',
            description: 'بركر دجاج مقلي مقرمش',
            ingredients: ['دجاج مقلي', 'خبز بركر', 'خس', 'مايونيز'],
            price: 1500, image: '', badge: '', is_offer: false
        },
        {
            id: 'b6', category: 'burger', name_ar: 'بركر دجاج بالجبنة', name_en: 'Cheese Chicken Burger',
            description: 'بركر دجاج مع جبنة ذائبة',
            ingredients: ['دجاج مقلي', 'جبنة', 'خبز بركر', 'خس', 'صلصة'],
            price: 2000, image: '', badge: '', is_offer: false
        },
        {
            id: 'b7', category: 'burger', name_ar: 'بركر دجاج دبل', name_en: 'Double Chicken Burger',
            description: 'بركر دجاج مزدوج',
            ingredients: ['دجاج مزدوج', 'خبز بركر', 'خس', 'مايونيز', 'صلصة'],
            price: 2000, image: '', badge: '', is_offer: false
        },
        {
            id: 'b8', category: 'burger', name_ar: 'بركر دجاج دبل بالجبنة', name_en: 'Double Cheese Chicken Burger',
            description: 'بركر دجاج مزدوج مع جبنة',
            ingredients: ['دجاج مزدوج', 'جبنة', 'خبز بركر', 'خس', 'طماطم'],
            price: 2500, image: '', badge: '', is_offer: false
        },

        // PIZZA
        {
            id: 'p1', category: 'pizza', name_ar: 'بيتزا دجاج', name_en: 'Chicken Pizza',
            description: 'بيتزا بالدجاج والجبنة',
            ingredients: ['عجينة بيتزا', 'دجاج', 'جبنة موزاريلا', 'صلصة بيتزا'],
            price: 5000, image: '', badge: '', is_offer: false
        },
        {
            id: 'p2', category: 'pizza', name_ar: 'بيتزا لحم', name_en: 'Beef Pizza',
            description: 'بيتزا باللحم البقري',
            ingredients: ['عجينة بيتزا', 'لحم بقري', 'جبنة موزاريلا', 'صلصة'],
            price: 6000, image: '', badge: '', is_offer: false
        },
        {
            id: 'p3', category: 'pizza', name_ar: 'بيتزا ببروني', name_en: 'Pepperoni Pizza',
            description: 'بيتزا بالببروني الإيطالي',
            ingredients: ['عجينة بيتزا', 'ببروني', 'جبنة موزاريلا', 'صلصة'],
            price: 6000, image: '', badge: '', is_offer: false
        },
        {
            id: 'p4', category: 'pizza', name_ar: 'بيتزا خضار', name_en: 'Vegetable Pizza',
            description: 'بيتزا نباتية بالخضار الطازج',
            ingredients: ['عجينة بيتزا', 'فلفل', 'طماطم', 'زيتون', 'جبنة', 'فطر'],
            price: 4000, image: '', badge: '', is_offer: false
        },
        {
            id: 'p5', category: 'pizza', name_ar: 'بيتزا ماركريتا', name_en: 'Margherita Pizza',
            description: 'بيتزا ماركريتا الكلاسيكية',
            ingredients: ['عجينة بيتزا', 'جبنة موزاريلا', 'طماطم', 'ريحان', 'صلصة'],
            price: 4000, image: '', badge: '', is_offer: false
        },

        // SANDWICH
        {
            id: 's1', category: 'sandwich', name_ar: 'زنكر دجاج', name_en: 'Zinger Chicken',
            description: 'ساندويش زنكر دجاج مقرمش',
            ingredients: ['دجاج زنكر', 'خبز طري', 'خس', 'مايونيز حار'],
            price: 3000, image: '', badge: '', is_offer: false
        },
        {
            id: 's2', category: 'sandwich', name_ar: 'زنكر بالجبنة', name_en: 'Zinger with Cheese',
            description: 'ساندويش زنكر مع جبنة',
            ingredients: ['دجاج زنكر', 'جبنة', 'خبز طري', 'خس', 'صلصة'],
            price: 3500, image: '', badge: '', is_offer: false
        },
        {
            id: 's3', category: 'sandwich', name_ar: 'فيلر', name_en: 'Fillet',
            description: 'ساندويش فيليه دجاج',
            ingredients: ['فيليه دجاج', 'خبز طري', 'خس', 'طماطم', 'مايونيز'],
            price: 3000, image: '', badge: '', is_offer: false
        },
        {
            id: 's4', category: 'sandwich', name_ar: 'فيلر بالجبنة', name_en: 'Fillet with Cheese',
            description: 'ساندويش فيليه مع جبنة',
            ingredients: ['فيليه دجاج', 'جبنة', 'خبز طري', 'خس', 'صلصة'],
            price: 3500, image: '', badge: '', is_offer: false
        },
        {
            id: 's5', category: 'sandwich', name_ar: 'سكالوب', name_en: 'Scallop',
            description: 'ساندويش سكالوب دجاج',
            ingredients: ['سكالوب دجاج', 'خبز طري', 'خس', 'مايونيز'],
            price: 2500, image: '', badge: '', is_offer: false
        },
        {
            id: 's6', category: 'sandwich', name_ar: 'سكالوب بالجبنة', name_en: 'Scallop with Cheese',
            description: 'ساندويش سكالوب مع جبنة',
            ingredients: ['سكالوب دجاج', 'جبنة', 'خبز طري', 'خس', 'صلصة'],
            price: 3000, image: '', badge: '', is_offer: false
        },
        {
            id: 's7', category: 'sandwich', name_ar: 'ناكيت', name_en: 'Nuggets',
            description: 'ساندويش ناجتس دجاج',
            ingredients: ['ناجتس دجاج', 'خبز طري', 'خس', 'كاتشب'],
            price: 2500, image: '', badge: '', is_offer: false
        },
        {
            id: 's8', category: 'sandwich', name_ar: 'ناكيت بالجبنة', name_en: 'Nuggets with Cheese',
            description: 'ساندويش ناجتس مع جبنة',
            ingredients: ['ناجتس دجاج', 'جبنة', 'خبز طري', 'خس', 'صلصة'],
            price: 3000, image: '', badge: '', is_offer: false
        },
        {
            id: 's9', category: 'sandwich', name_ar: 'فاهيتا دجاج', name_en: 'Chicken Fajita',
            description: 'ساندويش فاهيتا دجاج',
            ingredients: ['دجاج فاهيتا', 'فلفل', 'بصل', 'خبز طري', 'صلصة'],
            price: 3000, image: '', badge: '', is_offer: false
        },
        {
            id: 's10', category: 'sandwich', name_ar: 'فلاديفيا', name_en: 'Philly Steak',
            description: 'ساندويش فلاديفيا ستيك',
            ingredients: ['لحم ستيك', 'فلفل', 'بصل', 'جبنة', 'خبز طري'],
            price: 3500, image: '', badge: '', is_offer: false
        },

        // RIZO
        {
            id: 'r1', category: 'rizo', name_ar: 'ريزو كبير كالاسك', name_en: 'Large Classic Rizo',
            description: 'ريزو كلاسيكي كبير',
            ingredients: ['أرز', 'دجاج', 'خضار', 'بهارات'],
            price: 5000, image: '', badge: '', is_offer: false
        },
        {
            id: 'r2', category: 'rizo', name_ar: 'ريزو كبير سبايسي', name_en: 'Large Spicy Rizo',
            description: 'ريزو حار كبير',
            ingredients: ['أرز', 'دجاج حار', 'خضار', 'بهارات حارة'],
            price: 5000, image: '', badge: '', is_offer: false
        },
        {
            id: 'r3', category: 'rizo', name_ar: 'ريزو كبير مدخن', name_en: 'Large Smoked Rizo',
            description: 'ريزو مدخن كبير',
            ingredients: ['أرز', 'دجاج مدخن', 'خضار', 'بهارات'],
            price: 5000, image: '', badge: '', is_offer: false
        },
        {
            id: 'r4', category: 'rizo', name_ar: 'ريزو كبير اعشاب', name_en: 'Large Herbs Rizo',
            description: 'ريزو بالأعشاب كبير',
            ingredients: ['أرز', 'دجاج', 'أعشاب', 'خضار'],
            price: 6000, image: '', badge: '', is_offer: false
        },
        {
            id: 'r5', category: 'rizo', name_ar: 'ريزو صغير كالاسك', name_en: 'Small Classic Rizo',
            description: 'ريزو كلاسيكي صغير',
            ingredients: ['أرز', 'دجاج', 'خضار'],
            price: 4000, image: '', badge: '', is_offer: false
        },
        {
            id: 'r6', category: 'rizo', name_ar: 'ريزو صغير سبايسي', name_en: 'Small Spicy Rizo',
            description: 'ريزو حار صغير',
            ingredients: ['أرز', 'دجاج حار', 'خضار'],
            price: 4000, image: '', badge: '', is_offer: false
        },
        {
            id: 'r7', category: 'rizo', name_ar: 'ريزو صغير مدخن', name_en: 'Small Smoked Rizo',
            description: 'ريزو مدخن صغير',
            ingredients: ['أرز', 'دجاج مدخن', 'خضار'],
            price: 4000, image: '', badge: '', is_offer: false
        },
        {
            id: 'r8', category: 'rizo', name_ar: 'ريزو صغير اعشاب', name_en: 'Small Herbs Rizo',
            description: 'ريزو بالأعشاب صغير',
            ingredients: ['أرز', 'دجاج', 'أعشاب'],
            price: 4000, image: '', badge: '', is_offer: false
        },
        {
            id: 'r9', category: 'rizo', name_ar: 'ريزو صغير بالجبنة', name_en: 'Small Cheese Rizo',
            description: 'ريزو صغير مع جبنة',
            ingredients: ['أرز', 'دجاج', 'جبنة', 'خضار'],
            price: 5000, image: '', badge: '', is_offer: false
        },

        // ZINGER
        {
            id: 'z1', category: 'zinger', name_ar: 'صاج ايطالي لحم', name_en: 'Italian Beef Saj',
            description: 'صاج إيطالي باللحم',
            ingredients: ['لحم', 'خبز صاج', 'خضار', 'صلصة إيطالية'],
            price: 6000, image: '', badge: '', is_offer: false
        },
        {
            id: 'z2', category: 'zinger', name_ar: 'صاج ايطالي دجاج', name_en: 'Italian Chicken Saj',
            description: 'صاج إيطالي بالدجاج',
            ingredients: ['دجاج', 'خبز صاج', 'خضار', 'صلصة إيطالية'],
            price: 5000, image: '', badge: '', is_offer: false
        },
        {
            id: 'z3', category: 'zinger', name_ar: 'صاج تيوسير', name_en: 'Tawook Saj',
            description: 'صاج تاووق مشوي',
            ingredients: ['دجاج تاووق', 'خبز صاج', 'ثومية', 'خضار'],
            price: 3000, image: '', badge: '', is_offer: false
        },
        {
            id: 'z4', category: 'zinger', name_ar: 'صاج تيوسير بالجبنة', name_en: 'Tawook Cheese Saj',
            description: 'صاج تاووق مع جبنة',
            ingredients: ['دجاج تاووق', 'جبنة', 'خبز صاج', 'ثومية'],
            price: 3500, image: '', badge: '', is_offer: false
        },

        // SAJ
        {
            id: 'sa1', category: 'saj', name_ar: 'صاج لحم', name_en: 'Beef Saj',
            description: 'صاج باللحم البقري',
            ingredients: ['لحم بقري', 'خبز صاج', 'خضار', 'صلصة'],
            price: 4000, image: '', badge: '', is_offer: false
        },
        {
            id: 'sa2', category: 'saj', name_ar: 'صاج دجاج', name_en: 'Chicken Saj',
            description: 'صاج بالدجاج المشوي',
            ingredients: ['دجاج مشوي', 'خبز صاج', 'خضار', 'ثومية'],
            price: 3500, image: '', badge: '', is_offer: false
        },

        // DRINKS
        {
            id: 'd1', category: 'drinks', name_ar: 'كوكاكولا', name_en: 'Coca Cola',
            description: 'مشروب غازي منعش',
            ingredients: [],
            price: 1000, image: '', badge: '', is_offer: false
        },
        {
            id: 'd2', category: 'drinks', name_ar: 'فانتا', name_en: 'Fanta',
            description: 'مشروب غازي برتقالي',
            ingredients: [],
            price: 1000, image: '', badge: '', is_offer: false
        },
        {
            id: 'd3', category: 'drinks', name_ar: 'سفن اب', name_en: '7UP',
            description: 'مشروب غازي ليمون',
            ingredients: [],
            price: 1000, image: '', badge: '', is_offer: false
        },
        {
            id: 'd4', category: 'drinks', name_ar: 'ماء', name_en: 'Water',
            description: 'ماء معدني',
            ingredients: [],
            price: 500, image: '', badge: '', is_offer: false
        },
        {
            id: 'd5', category: 'drinks', name_ar: 'مشروب غازي', name_en: 'Soft Drink',
            description: 'مشروب غازي',
            ingredients: [],
            price: 1000, image: '', badge: '', is_offer: false
        },
        {
            id: 'd6', category: 'drinks', name_ar: 'بيبسي', name_en: 'Pepsi',
            description: 'مشروب غازي بيبسي',
            ingredients: [],
            price: 1000, image: '', badge: '', is_offer: false
        }
    ];
}

// ============================================
// LOAD OFFERS
// ============================================
function loadOffers() {
    AppState.offers = AppState.products.filter(p => p.is_offer === true);
}

// ============================================
// RENDER PRODUCTS
// ============================================
function renderProducts() {
    let filtered = [...AppState.products];

    // Filter by category
    if (AppState.currentCategory !== 'all') {
        filtered = filtered.filter(p => p.category === AppState.currentCategory);
    }

    // Filter by search
    if (AppState.searchQuery) {
        filtered = filtered.filter(p => 
            p.name_ar.includes(AppState.searchQuery) ||
            p.name_en.toLowerCase().includes(AppState.searchQuery) ||
            p.price.toString().includes(AppState.searchQuery)
        );
    }

    // Filter by search filter chip
    if (AppState.searchFilter !== 'all') {
        filtered = filtered.filter(p => p.category === AppState.searchFilter);
    }

    // Update count
    DOM.productsCount.textContent = `${filtered.length} منتج`;

    // Update title
    const categoryNames = {
        all: 'قائمتنا',
        burger: 'بركر',
        pizza: 'بيتزا',
        sandwich: 'ساندويش',
        rizo: 'ريزو',
        zinger: 'زنكر',
        saj: 'صاج',
        drinks: 'مشروبات'
    };
    DOM.productsTitle.textContent = categoryNames[AppState.currentCategory] || 'قائمتنا';

    // Render
    if (filtered.length === 0) {
        DOM.productsGrid.innerHTML = `
            <div class="no-results" style="grid-column: 1/-1; text-align: center; padding: 60px 20px;">
                <div style="font-size: 3rem; margin-bottom: 16px;">🔍</div>
                <h3 style="font-size: 1.2rem; margin-bottom: 8px;">لا توجد نتائج</h3>
                <p style="color: var(--color-gray);">جرب البحث بكلمات مختلفة</p>
            </div>
        `;
        return;
    }

    DOM.productsGrid.innerHTML = filtered.map((product, index) => `
        <article class="product-card" data-id="${product.id}" style="animation-delay: ${index * 0.05}s">
            <div class="product-image-wrapper" onclick="openProductModal('${product.id}')">
                ${product.badge ? `<span class="product-badge">${product.badge}</span>` : ''}
                <img 
                    class="product-image" 
                    src="${product.image || getCategoryImage(product.category)}" 
                    alt="${product.name_ar}"
                    loading="lazy"
                    onerror="this.src='${getCategoryImage(product.category)}'"
                >
            </div>
            <div class="product-info">
                <h3 class="product-name-ar">${product.name_ar}</h3>
                <p class="product-name-en">${product.name_en}</p>
                <p class="product-desc">${product.description}</p>
                ${product.ingredients && product.ingredients.length > 0 ? `
                    <div class="product-ingredients">
                        ${product.ingredients.slice(0, 3).map(ing => `<span class="ingredient-tag">${ing}</span>`).join('')}
                        ${product.ingredients.length > 3 ? `<span class="ingredient-tag">+${product.ingredients.length - 3}</span>` : ''}
                    </div>
                ` : ''}
                <div class="product-footer">
                    <span class="product-price">
                        ${product.price.toLocaleString()} <span class="currency">د.ع</span>
                    </span>
                    <button class="btn-add" onclick="addToCart('${product.id}', event)" aria-label="Add to cart">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <line x1="12" y1="5" x2="12" y2="19"/>
                            <line x1="5" y1="12" x2="19" y2="12"/>
                        </svg>
                    </button>
                </div>
            </div>
        </article>
    `).join('');
}

// ============================================
// CATEGORY IMAGES (Fallback)
// ============================================
function getCategoryImage(category) {
    const images = {
        burger: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=300&fit=crop',
        pizza: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&h=300&fit=crop',
        sandwich: 'https://images.unsplash.com/photo-1554433607-66b5efe9d304?w=400&h=300&fit=crop',
        rizo: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400&h=300&fit=crop',
        zinger: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=400&h=300&fit=crop',
        saj: 'https://images.unsplash.com/photo-1561651823-34a0658ebc9d?w=400&h=300&fit=crop',
        drinks: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400&h=300&fit=crop'
    };
    return images[category] || images.burger;
}

// ============================================
// RENDER OFFERS
// ============================================
function renderOffers() {
    if (AppState.offers.length === 0) {
        DOM.offersSection.style.display = 'none';
        return;
    }

    DOM.offersSection.style.display = 'block';
    DOM.offersGrid.innerHTML = AppState.offers.map((product, index) => `
        <article class="product-card" data-id="${product.id}" style="animation-delay: ${index * 0.05}s">
            <div class="product-image-wrapper" onclick="openProductModal('${product.id}')">
                <span class="product-badge">عرض خاص</span>
                <img 
                    class="product-image" 
                    src="${product.image || getCategoryImage(product.category)}" 
                    alt="${product.name_ar}"
                    loading="lazy"
                    onerror="this.src='${getCategoryImage(product.category)}'"
                >
            </div>
            <div class="product-info">
                <h3 class="product-name-ar">${product.name_ar}</h3>
                <p class="product-name-en">${product.name_en}</p>
                <p class="product-desc">${product.description}</p>
                <div class="product-footer">
                    <span class="product-price">
                        ${product.price.toLocaleString()} <span class="currency">د.ع</span>
                    </span>
                    <button class="btn-add" onclick="addToCart('${product.id}', event)" aria-label="Add to cart">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <line x1="12" y1="5" x2="12" y2="19"/>
                            <line x1="5" y1="12" x2="19" y2="12"/>
                        </svg>
                    </button>
                </div>
            </div>
        </article>
    `).join('');
}

// ============================================
// PRODUCT MODAL
// ============================================
function openProductModal(productId) {
    const product = AppState.products.find(p => p.id === productId);
    if (!product) return;

    DOM.modalContent.innerHTML = `
        <img class="modal-image" src="${product.image || getCategoryImage(product.category)}" alt="${product.name_ar}" onerror="this.src='${getCategoryImage(product.category)'">
        <div class="modal-body">
            <h2 class="modal-name-ar">${product.name_ar}</h2>
            <p class="modal-name-en">${product.name_en}</p>
            <p class="modal-desc">${product.description}</p>
            ${product.ingredients && product.ingredients.length > 0 ? `
                <p class="modal-ingredients-title">المكونات:</p>
                <div class="modal-ingredients">
                    ${product.ingredients.map(ing => `<span class="modal-ingredient-tag">${ing}</span>`).join('')}
                </div>
            ` : ''}
            <div class="modal-footer">
                <span class="modal-price">${product.price.toLocaleString()} د.ع</span>
                <button class="modal-add-btn" onclick="addToCart('${product.id}'); closeModal();">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                        <line x1="12" y1="5" x2="12" y2="19"/>
                        <line x1="5" y1="12" x2="19" y2="12"/>
                    </svg>
                    أضف إلى السلة
                </button>
            </div>
        </div>
    `;

    DOM.modalOverlay.classList.add('active');
    DOM.productModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    DOM.modalOverlay.classList.remove('active');
    DOM.productModal.classList.remove('active');
    document.body.style.overflow = '';
}

// ============================================
// CART FUNCTIONS
// ============================================
function addToCart(productId, event) {
    if (event) {
        event.stopPropagation();
        createRipple(event);
    }

    const product = AppState.products.find(p => p.id === productId);
    if (!product) return;

    const existingItem = AppState.cart.find(item => item.id === productId);

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        AppState.cart.push({
            id: product.id,
            name_ar: product.name_ar,
            name_en: product.name_en,
            price: product.price,
            image: product.image || getCategoryImage(product.category),
            quantity: 1,
            note: ''
        });
    }

    saveCart();
    updateCartUI();
    showToast(`تم إضافة ${product.name_ar} إلى السلة`, 'success');

    // Animate cart icon
    DOM.cartToggle.style.transform = 'scale(1.2)';
    setTimeout(() => {
        DOM.cartToggle.style.transform = '';
    }, 200);
}

function removeFromCart(productId) {
    AppState.cart = AppState.cart.filter(item => item.id !== productId);
    saveCart();
    updateCartUI();
    showToast('تم حذف المنتج من السلة', 'info');
}

function updateQuantity(productId, change) {
    const item = AppState.cart.find(item => item.id === productId);
    if (!item) return;

    item.quantity += change;

    if (item.quantity <= 0) {
        removeFromCart(productId);
        return;
    }

    saveCart();
    updateCartUI();
}

function updateNote(productId, note) {
    const item = AppState.cart.find(item => item.id === productId);
    if (item) {
        item.note = note;
        saveCart();
    }
}

function clearCart() {
    if (AppState.cart.length === 0) return;

    if (confirm('هل أنت متأكد من إفراغ السلة؟')) {
        AppState.cart = [];
        saveCart();
        updateCartUI();
        showToast('تم إفراغ السلة', 'info');
    }
}

function saveCart() {
    localStorage.setItem('kuoz_cart', JSON.stringify(AppState.cart));
}

function updateCartUI() {
    // Update count
    const totalItems = AppState.cart.reduce((sum, item) => sum + item.quantity, 0);
    DOM.cartCount.textContent = totalItems;
    DOM.cartCount.style.display = totalItems > 0 ? 'flex' : 'none';

    // Update items
    if (AppState.cart.length === 0) {
        DOM.cartEmpty.style.display = 'flex';
        DOM.cartFooter.style.display = 'none';
    } else {
        DOM.cartEmpty.style.display = 'none';
        DOM.cartFooter.style.display = 'block';

        DOM.cartItems.innerHTML = AppState.cart.map(item => `
            <div class="cart-item">
                <img class="cart-item-image" src="${item.image}" alt="${item.name_ar}" onerror="this.src='${getCategoryImage('burger')}'">
                <div class="cart-item-details">
                    <h4 class="cart-item-name">${item.name_ar}</h4>
                    <p class="cart-item-price">${(item.price * item.quantity).toLocaleString()} د.ع</p>
                    <textarea 
                        class="cart-item-note" 
                        placeholder="ملاحظات..."
                        rows="1"
                        onchange="updateNote('${item.id}', this.value)"
                    >${item.note || ''}</textarea>
                    <div class="cart-item-actions">
                        <button class="qty-btn" onclick="updateQuantity('${item.id}', -1)">−</button>
                        <span class="qty-value">${item.quantity}</span>
                        <button class="qty-btn" onclick="updateQuantity('${item.id}', 1)">+</button>
                        <button class="btn-remove" onclick="removeFromCart('${item.id}')">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"/>
                                <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');

        // Update total
        const total = AppState.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        DOM.cartTotal.textContent = `${total.toLocaleString()} د.ع`;
    }
}

function openCart() {
    DOM.cartOverlay.classList.add('active');
    DOM.cartSidebar.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeCart() {
    DOM.cartOverlay.classList.remove('active');
    DOM.cartSidebar.classList.remove('active');
    document.body.style.overflow = '';
}

// ============================================
// CONFIRM ORDER (WhatsApp)
// ============================================
function confirmOrder() {
    if (AppState.cart.length === 0) {
        showToast('السلة فارغة!', 'error');
        return;
    }

    const total = AppState.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    let message = '🍔 *Kuoz Burger - طلب جديد* 🍔\n';
    message += '═══════════════════════\n\n';

    AppState.cart.forEach((item, index) => {
        message += `${index + 1}. *${item.name_ar}*\n`;
        message += `   الكمية: ${item.quantity}\n`;
        message += `   السعر: ${(item.price * item.quantity).toLocaleString()} د.ع\n`;
        if (item.note) {
            message += `   ملاحظة: ${item.note}\n`;
        }
        message += '\n';
    });

    message += '═══════════════════════\n';
    message += `*الإجمالي: ${total.toLocaleString()} د.ع*\n`;
    message += '═══════════════════════\n';
    message += 'شكراً لاختياركم Kuoz Burger! 🙏';

    // Replace with your WhatsApp number
    const phoneNumber = '964XXXXXXXXXX'; // Update with actual number
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;

    window.open(whatsappUrl, '_blank');

    showToast('جاري تحويلك إلى واتساب...', 'success');
}

// ============================================
// TOAST NOTIFICATIONS
// ============================================
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = {
        success: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
        error: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
        info: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
    };

    toast.innerHTML = `${icons[type]}<span class="toast-message">${message}</span>`;
    DOM.toastContainer.appendChild(toast);

    // Auto remove
    setTimeout(() => {
        toast.classList.add('removing');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ============================================
// RIPPLE EFFECT
// ============================================
function createRipple(event) {
    const button = event.currentTarget;
    const ripple = document.createElement('span');
    ripple.className = 'ripple';

    const rect = button.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);

    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = (event.clientX - rect.left - size / 2) + 'px';
    ripple.style.top = (event.clientY - rect.top - size / 2) + 'px';

    button.appendChild(ripple);

    setTimeout(() => ripple.remove(), 600);
}

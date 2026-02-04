const API_URL = 'https://api.escuelajs.co/api/v1/products';

// --- State Variables (Biến trạng thái) ---
let allProducts = [];       // Dữ liệu gốc từ API
let displayedProducts = []; // Dữ liệu đang hiển thị (sau khi search/sort)
let currentPage = 1;
let pageSize = 10;
let sortConfig = { key: null, direction: 'asc' };
let myModal; // Biến giữ đối tượng Bootstrap Modal

// --- 1. Init & Fetch Data ---
document.addEventListener('DOMContentLoaded', () => {
    // Khởi tạo Modal của Bootstrap
    myModal = new bootstrap.Modal(document.getElementById('productModal'));
    
    fetchProducts();

    // Lắng nghe sự kiện tìm kiếm (OnChanged)
    document.getElementById('searchInput').addEventListener('input', handleSearch);
});

async function fetchProducts() {
    try {
        Swal.fire({title: 'Đang tải...', didOpen: () => Swal.showLoading()});
        
        const response = await fetch(API_URL);
        const data = await response.json();
        
        allProducts = data;
        displayedProducts = [...allProducts]; // Copy dữ liệu
        
        Swal.close();
        renderTable();
        renderPagination();
    } catch (error) {
        Swal.fire('Lỗi', 'Không thể tải dữ liệu từ API', 'error');
        console.error(error);
    }
}

// --- 2. Render Table ---
function renderTable() {
    const tbody = document.getElementById('productTableBody');
    tbody.innerHTML = '';

    // Tính toán phân trang
    const start = (currentPage - 1) * pageSize;
    const end = start + pageSize;
    const pageData = displayedProducts.slice(start, end);
    
    document.getElementById('totalItems').innerText = `Tổng số: ${displayedProducts.length} sản phẩm`;

    if (pageData.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">Không tìm thấy dữ liệu</td></tr>';
        return;
    }

    pageData.forEach(p => {
        // Xử lý ảnh (API này đôi khi trả về chuỗi JSON lỗi)
        let imgUrl = 'https://via.placeholder.com/60';
        if (p.images && p.images.length > 0) {
            // Loại bỏ các ký tự lạ ["..."] nếu có
            let cleanUrl = p.images[0].replace(/[\[\]"]/g, '');
            if(cleanUrl.startsWith('http')) imgUrl = cleanUrl;
        }

        const tr = document.createElement('tr');
        // Yêu cầu: Description hiển thị khi di chuột
        tr.setAttribute('title', `Mô tả: ${p.description}`);
        tr.setAttribute('data-bs-toggle', 'tooltip'); // (Optional) Bootstrap tooltip

        // Sự kiện click vào dòng để View/Edit
        tr.onclick = (e) => {
            // Tránh click nhầm khi đang bôi đen văn bản
            if(window.getSelection().toString().length === 0) {
                openEditModal(p.id);
            }
        };

        tr.innerHTML = `
            <td class="text-center">${p.id}</td>
            <td class="fw-bold text-primary">${p.title}</td>
            <td class="text-success fw-bold">$${p.price}</td>
            <td><span class="badge bg-info text-dark">${p.category ? p.category.name : 'N/A'}</span></td>
            <td class="text-center"><img src="${imgUrl}" class="product-thumb" onerror="this.src='https://via.placeholder.com/60'"></td>
        `;
        tbody.appendChild(tr);
    });
}

// --- 3. Pagination ---
function renderPagination() {
    const totalPages = Math.ceil(displayedProducts.length / pageSize);
    const paginationEl = document.getElementById('pagination');
    paginationEl.innerHTML = '';

    // Nút Previous
    const createItem = (text, page, isActive = false, isDisabled = false) => {
        const li = document.createElement('li');
        li.className = `page-item ${isActive ? 'active' : ''} ${isDisabled ? 'disabled' : ''}`;
        li.innerHTML = `<a class="page-link" href="#" onclick="changePage(${page}); return false;">${text}</a>`;
        return li;
    };

    paginationEl.appendChild(createItem('Trước', currentPage - 1, false, currentPage === 1));

    // Hiển thị tối đa 5 trang gần nhất
    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(totalPages, currentPage + 2);

    for (let i = startPage; i <= endPage; i++) {
        paginationEl.appendChild(createItem(i, i, i === currentPage));
    }

    paginationEl.appendChild(createItem('Sau', currentPage + 1, false, currentPage === totalPages || totalPages === 0));
}

function changePage(page) {
    const totalPages = Math.ceil(displayedProducts.length / pageSize);
    if (page < 1 || page > totalPages) return;
    currentPage = page;
    renderTable();
    renderPagination();
}

function changePageSize() {
    pageSize = parseInt(document.getElementById('pageSizeSelect').value);
    currentPage = 1;
    renderTable();
    renderPagination();
}

// --- 4. Search ---
function handleSearch(e) {
    const keyword = e.target.value.toLowerCase().trim();
    if (!keyword) {
        displayedProducts = [...allProducts];
    } else {
        displayedProducts = allProducts.filter(p => 
            p.title.toLowerCase().includes(keyword)
        );
    }
    // Sort lại nếu đang có config sort
    if(sortConfig.key) sortData(sortConfig.key, sortConfig.direction);
    
    currentPage = 1;
    renderTable();
    renderPagination();
}

// --- 5. Sort ---
function handleSort(key) {
    // Đảo chiều nếu click lại cột cũ
    if (sortConfig.key === key) {
        sortConfig.direction = sortConfig.direction === 'asc' ? 'desc' : 'asc';
    } else {
        sortConfig.key = key;
        sortConfig.direction = 'asc';
    }

    // Cập nhật icon
    document.querySelectorAll('.fa-sort').forEach(i => i.className = 'fa-solid fa-sort text-muted');
    const icon = document.getElementById(`sortIcon-${key}`);
    icon.className = `fa-solid fa-sort-${sortConfig.direction === 'asc' ? 'up' : 'down'}`;

    sortData(key, sortConfig.direction);
    renderTable();
}

function sortData(key, dir) {
    displayedProducts.sort((a, b) => {
        let valA = a[key];
        let valB = b[key];
        
        if (typeof valA === 'string') valA = valA.toLowerCase();
        if (typeof valB === 'string') valB = valB.toLowerCase();

        if (valA < valB) return dir === 'asc' ? -1 : 1;
        if (valA > valB) return dir === 'asc' ? 1 : -1;
        return 0;
    });
}

// --- 6. Export CSV ---
function exportToCSV() {
    if (displayedProducts.length === 0) {
        Swal.fire('Thông báo', 'Không có dữ liệu để xuất', 'warning');
        return;
    }

    const headers = ['ID', 'Title', 'Price', 'Category', 'Description'];
    const csvRows = displayedProducts.map(p => {
        const title = `"${(p.title || '').replace(/"/g, '""')}"`;
        const desc = `"${(p.description || '').replace(/"/g, '""')}"`;
        const cat = `"${(p.category ? p.category.name : '').replace(/"/g, '""')}"`;
        return [p.id, title, p.price, cat, desc].join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...csvRows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `products_export_${Date.now()}.csv`;
    link.click();
}

// --- 7. Modal & API Actions (Create / Update) ---

// Mở form tạo mới (Reset form)
function openCreateModal() {
    document.getElementById('modalTitle').innerText = 'Tạo Sản Phẩm Mới';
    document.getElementById('productForm').reset();
    document.getElementById('productId').value = ''; // ID rỗng => Create
    myModal.show();
}

// Mở form edit (Điền dữ liệu cũ)
function openEditModal(id) {
    const product = allProducts.find(p => p.id === id);
    if (!product) return;

    document.getElementById('modalTitle').innerText = `Chỉnh Sửa Sản Phẩm #${id}`;
    document.getElementById('productId').value = product.id;
    document.getElementById('inputTitle').value = product.title;
    document.getElementById('inputPrice').value = product.price;
    document.getElementById('inputDescription').value = product.description;
    document.getElementById('inputCategoryId').value = product.category ? product.category.id : 1;
    document.getElementById('inputImage').value = product.images[0] || '';
    
    myModal.show();
}

// Hàm lưu (Quyết định POST hay PUT)
async function saveProduct() {
    const id = document.getElementById('productId').value;
    const title = document.getElementById('inputTitle').value;
    const price = parseFloat(document.getElementById('inputPrice').value);
    const description = document.getElementById('inputDescription').value;
    const categoryId = parseInt(document.getElementById('inputCategoryId').value);
    const image = document.getElementById('inputImage').value;

    if(!title || !price) {
        Swal.fire('Lỗi', 'Vui lòng nhập Title và Price', 'warning');
        return;
    }

    const payload = {
        title,
        price,
        description,
        categoryId,
        images: [image || 'https://placehold.co/600x400']
    };

    // Nếu có ID -> Update (PUT), Không có ID -> Create (POST)
    const url = id ? `${API_URL}/${id}` : API_URL;
    const method = id ? 'PUT' : 'POST';

    try {
        Swal.showLoading();
        const res = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            Swal.fire('Thành công', `Đã ${id ? 'cập nhật' : 'tạo'} sản phẩm!`, 'success');
            myModal.hide();
            fetchProducts(); // Tải lại bảng
        } else {
            Swal.fire('Thất bại', 'API trả về lỗi', 'error');
        }
    } catch (error) {
        Swal.fire('Lỗi', 'Không thể kết nối Server', 'error');
    }
}
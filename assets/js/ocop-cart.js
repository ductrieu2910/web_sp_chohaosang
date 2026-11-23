/**
 * Giỏ hàng + Liên hệ mua hàng — JavaScript thuần, chuyển từ code Next.js Chợ Hào Sảng
 * (CartContext, CartDrawer, CartNotificationPopup, CheckoutModal, QuickQuoteModal, QuoteForm).
 *
 * - Giỏ hàng lưu ở localStorage của trình duyệt.
 * - Đặt hàng từ giỏ và form "Liên hệ mua hàng" gửi ngầm vào Google Form,
 *   Google Form tự ghi vào Google Sheet đã liên kết.
 *
 * Nút trong trang chỉ cần thuộc tính data-*, sản phẩm là JSON {id, code, name, url, image, price, priceDisplay, unit, spec}:
 *   data-ocop-add='{...}'       thêm vào giỏ (data-ocop-qty="#selector" để lấy số lượng, data-ocop-note="#selector" ghi chú)
 *   data-ocop-buy='{...}'       thêm vào giỏ rồi mở form đặt hàng
 *   data-ocop-quote='{...}'     mở form liên hệ mua hàng cho sản phẩm (để trống = form chung)
 *   data-ocop-cart-open         mở giỏ hàng
 *   data-ocop-cart-count        chỗ hiện số lượng trong giỏ
 */
(function () {
  'use strict';

  // ---------- Google Form (đã liên kết với Google Sheet) ----------
  var GOOGLE_FORM = {
    formId: '1FAIpQLSfguIveddCVPHBbbKzuY1HNPMk3fKKFvc4B8TPFxZ4VGcVR7A',
    entries: {
      fullName: 'entry.2126311057', // Họ và tên
      phone: 'entry.1577836532', // Số điện thoại / Zalo
      product: 'entry.1504826633', // Sản phẩm / Loại hải sản cần báo giá
      spec: 'entry.538571996', // Số lượng / Quy cách
      address: 'entry.782966687' // Khu vực nhận hàng / Địa chỉ
    }
  };
  var GOOGLE_FORM_URL = 'https://docs.google.com/forms/d/e/' + GOOGLE_FORM.formId + '/formResponse';

  var config = window.OCOP_CART || {};
  var STORAGE_KEY = 'ocop_cart_v1';
  var PLACEHOLDER = config.placeholder || '';

  // ---------- Icon (lucide) ----------
  var ICONS = {
    cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    minus: '<path d="M5 12h14"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    snowflake: '<path d="M2 12h20"/><path d="M12 2v20"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    mapPin: '<path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    note: '<path d="M12 20h9"/><path d="M16.38 3.62a1 1 0 0 1 3 3L7.37 18.64a2 2 0 0 1-.85.5l-2.87.84a.5.5 0 0 1-.62-.62l.84-2.87a2 2 0 0 1 .5-.85z"/>',
    fish: '<path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6Z"/><path d="M18 12v.5"/><path d="M16 17.93a9.77 9.77 0 0 1 0-11.86"/><path d="M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33"/>',
    scale: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    loader: '<path d="M21 12a9 9 0 1 1-6.219-8.56"/>',
    rotate: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>'
  };

  function icon(name, size, cls) {
    return '<svg class="oc-icon' + (cls ? ' ' + cls : '') + '" xmlns="http://www.w3.org/2000/svg" width="' + (size || 16) +
      '" height="' + (size || 16) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (ICONS[name] || '') + '</svg>';
  }

  // ---------- Tiện ích ----------
  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalize(value) {
    return String(value || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/đ/g, 'd')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function matchSearch(text, query) {
    var q = normalize(query);
    if (!q) return false;
    var t = normalize(text);
    return q.split(' ').every(function (word) {
      return t.indexOf(word) !== -1;
    });
  }

  function formatVnd(amount) {
    return new Intl.NumberFormat('vi-VN').format(Math.round(amount)) + '₫';
  }

  function formatQty(qty) {
    return String(Math.round(qty * 100) / 100).replace('.', ',');
  }

  function trackEvent(name, params) {
    if (typeof window.gtag === 'function') {
      window.gtag('event', name, params || {});
    }
  }

  function parseProduct(raw) {
    if (!raw) return null;
    try {
      var p = JSON.parse(raw);
      return p && p.name ? p : null;
    } catch (e) {
      return null;
    }
  }

  function newCode() {
    return 'OCOP-' + String(Date.now()).slice(-6);
  }

  function imgTag(src, alt, cls) {
    return '<img src="' + escapeHtml(src || PLACEHOLDER) + '" alt="' + escapeHtml(alt) + '" class="' + cls + '" loading="lazy"' +
      (PLACEHOLDER ? ' onerror="this.onerror=null;this.src=\'' + escapeHtml(PLACEHOLDER) + '\'"' : '') + '>';
  }

  // ---------- Gửi Google Form ----------
  function submitViaHiddenForm(values) {
    return new Promise(function (resolve) {
      var name = 'ocop_gform_' + Date.now();
      var iframe = document.createElement('iframe');
      iframe.name = name;
      iframe.style.display = 'none';
      var form = document.createElement('form');
      form.action = GOOGLE_FORM_URL;
      form.method = 'POST';
      form.target = name;
      form.style.display = 'none';
      Object.keys(values).forEach(function (key) {
        var input = document.createElement('input');
        input.type = 'hidden';
        input.name = GOOGLE_FORM.entries[key];
        input.value = values[key];
        form.appendChild(input);
      });
      document.body.appendChild(iframe);
      document.body.appendChild(form);
      iframe.onload = function () {
        resolve();
      };
      form.submit();
      setTimeout(function () {
        form.remove();
        iframe.remove();
        resolve();
      }, 4000);
    });
  }

  // values: {fullName, phone, product, spec, address}
  function sendToGoogleForm(values) {
    var body = new URLSearchParams();
    Object.keys(values).forEach(function (key) {
      body.append(GOOGLE_FORM.entries[key], values[key]);
    });
    if (!window.fetch) return submitViaHiddenForm(values);
    return fetch(GOOGLE_FORM_URL, { method: 'POST', mode: 'no-cors', body: body }).catch(function () {
      return submitViaHiddenForm(values);
    });
  }

  // ---------- Giỏ hàng (state) ----------
  var items = [];
  try {
    var stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (Array.isArray(stored)) {
      items = stored.filter(function (it) {
        return it && it.id && it.name && it.quantity > 0;
      });
    }
  } catch (e) {
    items = [];
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      // bộ nhớ trình duyệt bị chặn: giỏ chỉ còn trong trang hiện tại
    }
  }

  function totalCount() {
    return items.reduce(function (sum, it) {
      return sum + it.quantity;
    }, 0);
  }

  function totalPrice() {
    return items.reduce(function (sum, it) {
      return it.price > 0 ? sum + it.price * it.quantity : sum;
    }, 0);
  }

  function hasQuoteOnly() {
    return items.some(function (it) {
      return !(it.price > 0);
    });
  }

  function changed() {
    save();
    renderBadges();
    if (drawerOpen) renderDrawer();
  }

  function addToCart(product, qty, note) {
    qty = qty > 0 ? qty : 1;
    var idx = -1;
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === product.id) idx = i;
    }
    var record;
    if (idx !== -1) {
      record = items[idx];
      record.quantity = Math.round((record.quantity + qty) * 100) / 100;
      if (note) record.note = note;
    } else {
      record = {
        id: product.id,
        code: product.code || '',
        name: product.name,
        url: product.url || '',
        image: product.image || '',
        price: product.price > 0 ? product.price : null,
        priceDisplay: product.priceDisplay || 'Liên hệ',
        unit: product.unit || '',
        spec: product.spec || '',
        note: note || '',
        quantity: qty
      };
      items.unshift(record);
    }
    changed();
    trackEvent('add_to_cart', { productId: product.id, productName: product.name, quantity: qty });
    return record;
  }

  function updateQty(id, qty) {
    items = qty <= 0
      ? items.filter(function (it) { return it.id !== id; })
      : items.map(function (it) {
        if (it.id === id) it.quantity = Math.round(qty * 100) / 100;
        return it;
      });
    changed();
  }

  function removeItem(id) {
    items = items.filter(function (it) {
      return it.id !== id;
    });
    changed();
  }

  function clearCart() {
    items = [];
    changed();
  }

  function renderBadges() {
    var count = totalCount();
    document.querySelectorAll('[data-ocop-cart-count]').forEach(function (el) {
      el.textContent = count > 99 ? '99+' : formatQty(count);
      el.hidden = count <= 0;
    });
  }

  // ---------- Lớp phủ dùng chung (khóa cuộn, Escape) ----------
  var root = document.createElement('div');
  root.className = 'oc-root';
  var openLayers = [];

  function lockScroll() {
    document.body.classList.toggle('oc-locked', openLayers.length > 0);
  }

  function showLayer(el, onClose) {
    if (!el.parentNode) root.appendChild(el);
    el.hidden = false;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        el.classList.add('is-visible');
      });
    });
    openLayers = openLayers.filter(function (l) { return l.el !== el; });
    openLayers.push({ el: el, onClose: onClose });
    lockScroll();
  }

  function hideLayer(el) {
    el.classList.remove('is-visible');
    openLayers = openLayers.filter(function (l) { return l.el !== el; });
    lockScroll();
    setTimeout(function () {
      if (!el.classList.contains('is-visible')) el.hidden = true;
    }, 300);
  }

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || openLayers.length === 0) return;
    var top = openLayers[openLayers.length - 1];
    if (top.onClose) top.onClose();
  });

  // ---------- Ngăn kéo giỏ hàng ----------
  var drawer = document.createElement('div');
  drawer.className = 'oc-drawer';
  drawer.hidden = true;
  drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-modal', 'true');
  drawer.setAttribute('aria-labelledby', 'oc-drawer-title');
  var drawerOpen = false;

  function renderDrawer() {
    var count = totalCount();
    var total = totalPrice();
    var html = '<div class="oc-backdrop" data-oc-close-cart></div>' +
      '<aside class="oc-drawer-panel">' +
      '<div class="oc-drawer-head">' +
      '<div class="oc-drawer-title-wrap"><span class="oc-round-icon">' + icon('cart', 20) + '</span><div>' +
      '<h2 id="oc-drawer-title" class="oc-drawer-title"><span>Giỏ Hàng Của Bạn</span>' +
      (count > 0 ? '<span class="oc-pill-count">' + formatQty(count) + '</span>' : '') + '</h2>' +
      '<p class="oc-muted-sm">' + (items.length > 0 ? items.length + ' loại sản phẩm đã chọn' : 'Chưa có sản phẩm') + '</p>' +
      '</div></div>' +
      '<div class="oc-drawer-head-actions">' +
      (items.length > 0 ? '<button type="button" class="oc-link-btn" data-oc-clear title="Xóa toàn bộ giỏ hàng">Xóa tất cả</button>' : '') +
      '<button type="button" class="oc-close-btn" data-oc-close-cart aria-label="Đóng giỏ hàng">' + icon('x', 16) + '</button>' +
      '</div></div>' +
      '<div class="oc-drawer-banner">' + icon('snowflake', 14) + '<span>Đóng thùng xốp ướp đá gel / chạy oxy tiêu chuẩn giao tận nơi</span></div>' +
      '<div class="oc-drawer-body">';

    if (items.length === 0) {
      html += '<div class="oc-empty">' +
        '<div class="oc-empty-icon">' + icon('cart', 40) + '</div>' +
        '<h3>Giỏ hàng của bạn đang trống</h3>' +
        '<p>Hãy dạo quanh cửa hàng và chọn các loại tôm, cua, cá, mực tươi ngon đạt chuẩn nhé!</p>' +
        '<a href="' + escapeHtml(config.baseUrl || '/') + '" class="oc-btn oc-btn-primary">Khám Phá Sản Phẩm Ngay ' + icon('arrowRight', 16) + '</a>' +
        '</div>';
    } else {
      html += '<ul class="oc-cart-list">';
      items.forEach(function (it, idx) {
        html += '<li class="oc-cart-row" style="animation-delay:' + Math.min(idx * 50, 300) + 'ms">' +
          '<a href="' + escapeHtml(it.url) + '" class="oc-cart-thumb">' + imgTag(it.image, it.name, '') + '</a>' +
          '<div class="oc-cart-info">' +
          '<a href="' + escapeHtml(it.url) + '" class="oc-cart-name">' + escapeHtml(it.name) + '</a>' +
          (it.spec ? '<p class="oc-muted-sm oc-truncate">Quy cách: ' + escapeHtml(it.spec) + '</p>' : '') +
          (it.note ? '<p class="oc-muted-sm oc-truncate">Ghi chú: ' + escapeHtml(it.note) + '</p>' : '') +
          '<div class="oc-cart-price">' + escapeHtml(it.priceDisplay) + '</div>' +
          '<div class="oc-cart-controls">' +
          '<div class="oc-qty">' +
          '<button type="button" data-oc-qty="-1" data-id="' + escapeHtml(it.id) + '" aria-label="Giảm số lượng">' + icon('minus', 12) + '</button>' +
          '<span>' + formatQty(it.quantity) + '</span>' +
          '<button type="button" data-oc-qty="1" data-id="' + escapeHtml(it.id) + '" aria-label="Tăng số lượng">' + icon('plus', 12) + '</button>' +
          '</div>' +
          '<button type="button" class="oc-trash" data-oc-remove="' + escapeHtml(it.id) + '" title="Xóa sản phẩm này" aria-label="Xóa sản phẩm">' + icon('trash', 16) + '</button>' +
          '</div></div></li>';
      });
      html += '</ul>';
    }
    html += '</div>';

    if (items.length > 0) {
      html += '<div class="oc-drawer-foot">' +
        '<div class="oc-sum-row"><span>Số lượng sản phẩm:</span><strong>' + formatQty(count) + ' sản phẩm (' + items.length + ' loại)</strong></div>' +
        '<div class="oc-sum-total"><span>Tạm tính:</span><div>' +
        '<span class="oc-total">' + (total > 0 ? formatVnd(total) : 'Báo giá theo thời giá') + '</span>' +
        (hasQuoteOnly() && total > 0 ? '<p class="oc-muted-sm">(+ các mặt hàng báo giá theo mẻ)</p>' : '') +
        '</div></div>' +
        '<button type="button" class="oc-btn oc-btn-primary oc-btn-block oc-btn-lg" data-oc-checkout>' + icon('checkCircle', 18) +
        '<span>Tiến Hành Đặt Hàng (' + formatQty(count) + ')</span>' + icon('arrowRight', 16, 'oc-shift') + '</button>' +
        '<button type="button" class="oc-link-btn oc-link-center" data-oc-close-cart>← Tiếp tục xem thêm sản phẩm khác</button>' +
        '</div>';
    }
    html += '</aside>';
    drawer.innerHTML = html;
  }

  function openCart() {
    dismissToast();
    renderDrawer();
    drawerOpen = true;
    showLayer(drawer, closeCart);
  }

  function closeCart() {
    drawerOpen = false;
    hideLayer(drawer);
  }

  drawer.addEventListener('click', function (e) {
    var t = e.target.closest('button, a, [data-oc-close-cart]');
    if (!t) return;
    if (t.hasAttribute('data-oc-close-cart')) {
      closeCart();
    } else if (t.hasAttribute('data-oc-clear')) {
      if (window.confirm('Xóa toàn bộ sản phẩm trong giỏ hàng?')) clearCart();
    } else if (t.hasAttribute('data-oc-qty')) {
      var id = t.getAttribute('data-id');
      var step = parseFloat(t.getAttribute('data-oc-qty'));
      items.forEach(function (it) {
        if (it.id === id) updateQty(id, it.quantity + step);
      });
    } else if (t.hasAttribute('data-oc-remove')) {
      removeItem(t.getAttribute('data-oc-remove'));
    } else if (t.hasAttribute('data-oc-checkout')) {
      closeCart();
      openCheckout();
    }
  });

  // ---------- Thông báo "Đã thêm vào giỏ" ----------
  var toast = document.createElement('div');
  toast.className = 'oc-toast';
  toast.hidden = true;
  toast.setAttribute('role', 'status');
  var toastTimer = null;

  function showToast(record, qtyAdded) {
    toast.innerHTML =
      '<div class="oc-toast-head"><span class="oc-toast-ok">' + icon('check', 14) + '</span>' +
      '<strong>Đã thêm vào giỏ hàng thành công!</strong>' +
      '<button type="button" class="oc-toast-x" data-oc-toast-close aria-label="Đóng thông báo">' + icon('x', 14) + '</button></div>' +
      '<div class="oc-toast-body">' +
      '<div class="oc-toast-thumb">' + imgTag(record.image, record.name, '') + '</div>' +
      '<div class="oc-toast-info"><div class="oc-toast-name">' + escapeHtml(record.name) + '</div>' +
      '<div class="oc-toast-meta"><span class="oc-chip">Số lượng: +' + formatQty(qtyAdded) + (record.unit ? ' ' + escapeHtml(record.unit) : '') + '</span>' +
      '<span class="oc-toast-price">' + escapeHtml(record.priceDisplay) + '</span></div></div></div>' +
      '<div class="oc-toast-actions">' +
      '<button type="button" class="oc-btn oc-btn-ghost" data-oc-toast-close>Tiếp Tục Xem</button>' +
      '<button type="button" class="oc-btn oc-btn-primary" data-oc-toast-cart>Xem Giỏ (' + formatQty(totalCount()) + ') ' + icon('arrowRight', 14) + '</button>' +
      '</div><div class="oc-toast-bar"></div>';
    if (!toast.parentNode) root.appendChild(toast);
    toast.hidden = false;
    toast.classList.remove('is-visible');
    void toast.offsetWidth; // chạy lại hiệu ứng thanh thời gian
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(dismissToast, 4500);
  }

  function dismissToast() {
    clearTimeout(toastTimer);
    toast.classList.remove('is-visible');
    setTimeout(function () {
      if (!toast.classList.contains('is-visible')) toast.hidden = true;
    }, 250);
  }

  toast.addEventListener('click', function (e) {
    if (e.target.closest('[data-oc-toast-close]')) dismissToast();
    if (e.target.closest('[data-oc-toast-cart]')) openCart();
  });

  // ---------- Modal dùng chung ----------
  function createModal(id, extraClass) {
    var el = document.createElement('div');
    el.className = 'oc-modal ' + (extraClass || '');
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', id + '-title');
    return el;
  }

  function fieldHtml(opts) {
    var control = opts.textarea
      ? '<textarea name="' + opts.name + '" rows="2" placeholder="' + escapeHtml(opts.placeholder) + '">' + escapeHtml(opts.value || '') + '</textarea>'
      : '<input type="' + (opts.type || 'text') + '" name="' + opts.name + '" value="' + escapeHtml(opts.value || '') + '" placeholder="' +
        escapeHtml(opts.placeholder) + '"' + (opts.required ? ' required' : '') + (opts.autocomplete ? ' autocomplete="' + opts.autocomplete + '"' : '') + '>';
    return '<label class="oc-field"><span class="oc-label">' + icon(opts.icon, 14, opts.required ? 'oc-text-primary' : 'oc-text-muted') +
      '<span>' + opts.label + (opts.required ? ' <em class="oc-req">*</em>' : '') + '</span></span>' + control + '</label>';
  }

  function contactHotlineBtn(cls) {
    if (!config.hotlineTel) return '';
    return '<a href="tel:' + escapeHtml(config.hotlineTel) + '" class="oc-btn oc-btn-primary ' + (cls || '') + '" data-oc-track-call>' +
      icon('phone', 16) + '<span>Gọi Hotline: ' + escapeHtml(config.hotlineDisplay) + '</span></a>';
  }

  // ---------- Form đặt hàng từ giỏ (CheckoutModal) ----------
  var checkout = createModal('oc-checkout', 'oc-modal--center');
  var checkoutState = { submitting: false, success: false, code: '', phone: '', showItems: false, values: {} };

  function checkoutSummary(values) {
    var products = items.map(function (it, idx) {
      return (idx + 1) + '. ' + it.name + (it.code ? ' (' + it.code + ')' : '') + ' - SL: ' + formatQty(it.quantity) +
        (it.unit ? ' ' + it.unit : '') + ' [' + it.priceDisplay + ']' + (it.note ? ' - Ghi chú: ' + it.note : '');
    }).join('\n');
    var total = totalPrice();
    var spec = 'Mã đơn: ' + values.code + ' | Tổng ' + formatQty(totalCount()) + ' sản phẩm (' + items.length + ' loại) | Tạm tính: ' +
      (total > 0 ? formatVnd(total) : 'Thời giá / Liên hệ') + (values.notes ? ' | Ghi chú: ' + values.notes : '');
    return { product: products, spec: spec };
  }

  function renderCheckout() {
    var s = checkoutState;
    var total = totalPrice();
    var html = '<div class="oc-backdrop" data-oc-close-checkout></div><div class="oc-modal-box oc-modal-box--sm">' +
      '<div class="oc-modal-head oc-modal-head--cream"><div class="oc-drawer-title-wrap"><span class="oc-round-icon oc-round-icon--sm">' + icon('cart', 18) + '</span><div>' +
      '<h2 id="oc-checkout-title" class="oc-modal-title-sm">' + (s.success ? 'Đặt Hàng Thành Công!' : 'Xác Nhận Đơn Đặt Hàng') + '</h2>' +
      (s.success ? '' : '<p class="oc-muted-sm">Điền 1 lần thông tin nhận hàng cho toàn bộ giỏ hàng</p>') +
      '</div></div><button type="button" class="oc-close-btn" data-oc-close-checkout aria-label="Đóng cửa sổ"' + (s.submitting ? ' disabled' : '') + '>' + icon('x', 16) + '</button></div>';

    if (s.success) {
      html += '<div class="oc-success">' +
        '<div class="oc-success-icon">' + icon('checkCircle', 36) + '</div>' +
        '<span class="oc-code">Mã đơn hàng: ' + escapeHtml(s.code) + '</span>' +
        '<h3>Cảm ơn Quý khách đã đặt hàng!</h3>' +
        '<p>Đơn hàng của bạn đã được chuyển tới bộ phận điều phối. Nhân viên ' + escapeHtml(config.brand || '') +
        ' sẽ gọi trực tiếp đến số điện thoại <strong>' + escapeHtml(s.phone) + '</strong> trong ít phút để xác nhận và đóng thùng giao hàng.</p>' +
        '<div class="oc-process"><div class="oc-process-head">' + icon('truck', 16) + '<span>Quy trình xử lý đơn hàng:</span></div><ul>' +
        '<li>Gọi điện xác nhận trọng lượng thực tế &amp; giờ giao.</li>' +
        '<li>Đóng thùng xốp ướp đá gel hoặc cấp oxy giữ tươi sống.</li>' +
        '<li>Khách hàng được đồng kiểm chất lượng trước khi thanh toán.</li></ul></div>' +
        '<div class="oc-success-actions">' + contactHotlineBtn() +
        '<button type="button" class="oc-btn oc-btn-outline" data-oc-close-checkout>Đóng &amp; Tiếp tục mua sắm</button></div></div>';
    } else {
      html += '<form class="oc-form" novalidate>' +
        '<div class="oc-summary">' +
        '<button type="button" class="oc-summary-head" data-oc-toggle-items aria-expanded="' + (s.showItems ? 'true' : 'false') + '">' +
        '<span>Giỏ hàng: <strong class="oc-text-primary">' + formatQty(totalCount()) + ' sản phẩm (' + items.length + ' món)</strong></span>' +
        '<span class="oc-summary-total">' + (total > 0 ? formatVnd(total) : 'Thời giá') + icon('chevronDown', 16, s.showItems ? 'oc-rotate' : '') + '</span></button>' +
        (s.showItems ? '<div class="oc-summary-list">' + items.map(function (it) {
          return '<div class="oc-summary-item"><span class="oc-summary-name">' + imgTag(it.image, it.name, '') +
            '<span class="oc-truncate">' + escapeHtml(it.name) + '</span><span class="oc-text-muted">x' + formatQty(it.quantity) + '</span></span>' +
            '<span class="oc-summary-price">' + escapeHtml(it.priceDisplay) + '</span></div>';
        }).join('') + '</div>' : '') +
        '</div>' +
        fieldHtml({ name: 'fullName', label: 'Họ và tên người nhận', icon: 'user', required: true, placeholder: 'Ví dụ: Anh Hoàng / Chị Mai', value: s.values.fullName, autocomplete: 'name' }) +
        fieldHtml({ name: 'phone', type: 'tel', label: 'Số điện thoại / Zalo nhận đơn', icon: 'phone', required: true, placeholder: 'Số điện thoại nhân viên gọi chốt đơn...', value: s.values.phone, autocomplete: 'tel' }) +
        fieldHtml({ name: 'address', label: 'Khu vực / Địa chỉ nhận hàng', icon: 'mapPin', required: true, placeholder: 'Ví dụ: 123 Cầu Giấy, Hà Nội...', value: s.values.address, autocomplete: 'street-address' }) +
        fieldHtml({ name: 'notes', textarea: true, label: 'Ghi chú thêm (tùy chọn)', icon: 'note', placeholder: 'Yêu cầu giờ giao, làm sạch, đóng thùng xốp đá gel...', value: s.values.notes }) +
        '<p class="oc-error" data-oc-error hidden></p>' +
        '<div class="oc-form-foot"><button type="submit" class="oc-btn oc-btn-primary oc-btn-block oc-btn-lg"' + (s.submitting || items.length === 0 ? ' disabled' : '') + '>' +
        (s.submitting ? icon('loader', 16, 'oc-spin') + '<span>Đang gửi đơn hàng...</span>'
          : icon('shield', 18) + '<span>Xác Nhận Đặt Hàng (' + formatQty(totalCount()) + ' sản phẩm)</span>') +
        '</button><p class="oc-muted-sm oc-center">Thông tin được bảo mật và tự động đồng bộ vào hệ thống điều phối ' + escapeHtml(config.brand || '') + '.</p></div>' +
        '</form>';
    }
    html += '</div>';
    checkout.innerHTML = html;
  }

  function readForm(form) {
    var values = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (el.name) values[el.name] = el.value.trim();
    });
    return values;
  }

  function showError(form, message) {
    var box = form.querySelector('[data-oc-error]');
    if (!box) return;
    box.textContent = message;
    box.hidden = !message;
  }

  function openCheckout() {
    dismissToast();
    checkoutState.success = false;
    checkoutState.submitting = false;
    renderCheckout();
    showLayer(checkout, closeCheckout);
  }

  function closeCheckout() {
    if (checkoutState.submitting) return;
    hideLayer(checkout);
  }

  checkout.addEventListener('click', function (e) {
    if (e.target.closest('[data-oc-close-checkout]')) {
      closeCheckout();
    } else if (e.target.closest('[data-oc-toggle-items]')) {
      var form = checkout.querySelector('form');
      if (form) checkoutState.values = readForm(form);
      checkoutState.showItems = !checkoutState.showItems;
      renderCheckout();
    } else if (e.target.closest('[data-oc-track-call]')) {
      trackEvent('click_call_hotline', { sourceLocation: 'checkout_success' });
    }
  });

  checkout.addEventListener('submit', function (e) {
    e.preventDefault();
    var form = e.target;
    var values = readForm(form);
    checkoutState.values = values;
    showError(form, '');
    if (!values.fullName) return showError(form, 'Vui lòng nhập họ và tên người nhận.');
    if (!values.phone || values.phone.length < 8) return showError(form, 'Vui lòng nhập số điện thoại hoặc Zalo chính xác để nhận đơn.');
    if (!values.address) return showError(form, 'Vui lòng nhập địa chỉ nhận hàng.');
    if (items.length === 0) return showError(form, 'Giỏ hàng đang trống.');

    checkoutState.submitting = true;
    checkoutState.code = newCode();
    var summary = checkoutSummary({ code: checkoutState.code, notes: values.notes });
    var count = totalCount();
    var total = totalPrice();
    renderCheckout();

    sendToGoogleForm({
      fullName: values.fullName,
      phone: values.phone,
      product: summary.product,
      spec: summary.spec,
      address: values.address
    }).then(function () {
      trackEvent('submit_cart_order', { orderCode: checkoutState.code, totalItems: count, totalPrice: total });
      checkoutState.submitting = false;
      checkoutState.success = true;
      checkoutState.phone = values.phone;
      checkoutState.values = {};
      checkoutState.showItems = false;
      clearCart();
      renderCheckout();
    });
  });

  // ---------- Form liên hệ mua hàng / báo giá (QuickQuoteModal + QuoteForm) ----------
  var quote = createModal('oc-quote', 'oc-modal--sheet');
  var quoteState = null;
  var catalog = null;

  function loadCatalog() {
    if (catalog || !config.productsApi || !window.fetch) return;
    catalog = [];
    fetch(config.productsApi, { credentials: 'same-origin' })
      .then(function (res) { return res.ok ? res.json() : []; })
      .catch(function () { return []; })
      .then(function (data) {
        catalog = Array.isArray(data) ? data : [];
      });
  }

  function newRow(product) {
    return {
      key: 'r' + Date.now() + Math.random().toString(16).slice(2, 6),
      product: product ? product.name + (product.code ? ' (' + product.code + ')' : '') : '',
      spec: product ? (product.spec || '') : ''
    };
  }

  function rowHtml(row, index, total) {
    return '<div class="oc-row" data-row="' + index + '">' +
      '<div class="oc-row-head"><span class="oc-row-no"><span>' + (index + 1) + '</span>Sản phẩm #' + (index + 1) + '</span>' +
      (total > 1 ? '<button type="button" class="oc-row-remove" data-oc-row-remove="' + index + '" title="Xóa mặt hàng này">' + icon('trash', 14) + '<span>Xóa</span></button>' : '') +
      '</div><div class="oc-row-grid">' +
      '<div class="oc-field oc-ac"><span class="oc-label"><span>Tên sản phẩm <em class="oc-req">*</em></span></span>' +
      '<div class="oc-input-icon"><input type="text" data-oc-row-product="' + index + '" value="' + escapeHtml(row.product) +
      '" placeholder="Gõ để tìm: Tôm sú, Cua Cà Mau, Mực..." autocomplete="off" required>' + icon('search', 16) + '</div>' +
      '<div class="oc-ac-list" data-oc-ac="' + index + '" hidden></div></div>' +
      '<label class="oc-field"><span class="oc-label oc-label-split"><span>' + icon('scale', 14, 'oc-text-muted') + '<span>Số lượng / Quy cách</span></span>' +
      '<small>Không bắt buộc</small></span>' +
      '<input type="text" data-oc-row-spec="' + index + '" value="' + escapeHtml(row.spec) + '" placeholder="Ví dụ: 2kg, size 15-20 con/kg..."></label>' +
      '</div></div>';
  }

  function renderQuote() {
    var s = quoteState;
    var p = s.product;
    var html = '<div class="oc-backdrop" data-oc-close-quote></div><div class="oc-modal-box oc-modal-box--lg oc-modal-box--cream">' +
      '<div class="oc-modal-head"><div>' +
      '<h2 id="oc-quote-title" class="oc-modal-title">' + (p ? 'Đặt mua / Báo giá: ' + escapeHtml(p.name) : 'Gửi Yêu Cầu Đặt Hàng &amp; Báo Giá') + '</h2>' +
      (p && p.code ? '<p class="oc-muted-sm">Mã SP: <strong>' + escapeHtml(p.code) + '</strong></p>' : '') +
      '</div><button type="button" class="oc-close-btn oc-close-btn--lg" data-oc-close-quote aria-label="Đóng cửa sổ hỏi giá">' + icon('x', 20) + '</button></div>';

    if (p && p.price !== undefined) {
      html += '<div class="oc-upsell"><span>' + icon('cart', 16, 'oc-text-primary') + '<span>Muốn mua thêm sản phẩm khác và chỉ điền 1 form?</span></span>' +
        '<button type="button" class="oc-btn oc-btn-primary oc-btn-xs" data-oc-quote-to-cart>+ Thêm vào giỏ hàng</button></div>';
    }

    if (config.hotlineTel || config.hasChat) {
      html += '<div class="oc-card"><p class="oc-overline">Cách 1: Liên hệ trực tiếp nhận giá ngay lập tức</p><div class="oc-grid-2">' +
        (config.hotlineTel ? '<a href="tel:' + escapeHtml(config.hotlineTel) + '" class="oc-btn oc-btn-primary oc-btn-lg" data-oc-track-call>' + icon('phone', 16) +
          '<span>Gọi: ' + escapeHtml(config.hotlineDisplay) + '</span></a>' : '') +
        (config.hasChat ? '<button type="button" class="oc-btn oc-btn-primary oc-btn-lg" data-oc-chat>' + icon('chat', 18) + '<span>Chat Trực Tiếp Trên Web</span></button>' : '') +
        '</div></div>';
    }

    html += '<div class="oc-quote-form-wrap"><p class="oc-overline">' + (config.hotlineTel || config.hasChat ? 'Cách 2: ' : '') +
      'Điền biểu mẫu báo giá – Tiếp nhận và phản hồi nhanh</p><div class="oc-form-card">' +
      '<div class="oc-form-card-head"><span>' + icon('shield', 16, 'oc-text-primary') + '<span>' +
      (p ? 'Yêu cầu báo giá: <strong class="oc-text-primary">' + escapeHtml(p.name) + '</strong>' : 'Biểu mẫu tiếp nhận yêu cầu báo giá trực tuyến') +
      '</span></span><small>Phản hồi trong 15 phút</small></div><div class="oc-form-card-body">';

    if (s.success) {
      html += '<div class="oc-success oc-success--compact">' +
        '<div class="oc-success-icon">' + icon('checkCircle', 30) + '</div>' +
        '<span class="oc-code">Mã yêu cầu: ' + escapeHtml(s.code) + '</span>' +
        '<h3>Gửi Yêu Cầu Báo Giá Thành Công!</h3>' +
        '<p>Đội ngũ ' + escapeHtml(config.brand || '') + ' đã nhận được thông tin và sẽ liên hệ số điện thoại <strong>' + escapeHtml(s.phone) +
        '</strong> trong ít phút để gửi bảng báo giá thực tế.</p>' +
        '<div class="oc-success-actions">' + contactHotlineBtn() +
        '<button type="button" class="oc-btn oc-btn-outline" data-oc-quote-reset>' + icon('rotate', 14) + '<span>Gửi yêu cầu khác</span></button></div></div>';
    } else {
      html += '<form class="oc-form" novalidate><div class="oc-grid-2">' +
        fieldHtml({ name: 'fullName', label: 'Họ và tên', icon: 'user', required: true, placeholder: 'Ví dụ: Nguyễn Văn A...', value: s.values.fullName, autocomplete: 'name' }) +
        fieldHtml({ name: 'phone', type: 'tel', label: 'Số điện thoại / Zalo', icon: 'phone', required: true, placeholder: 'Số điện thoại nhận báo giá...', value: s.values.phone, autocomplete: 'tel' }) +
        '</div><div class="oc-rows"><div class="oc-rows-head"><span class="oc-label">' + icon('fish', 16, 'oc-text-primary') +
        '<span>Danh sách sản phẩm cần báo giá <em class="oc-req">*</em></span></span><small>' +
        (s.rows.length > 1 ? s.rows.length + ' mặt hàng' : 'Có thể thêm nhiều món') + '</small></div>' +
        s.rows.map(function (row, i) { return rowHtml(row, i, s.rows.length); }).join('') +
        '<div class="oc-rows-foot"><button type="button" class="oc-btn oc-btn-soft" data-oc-row-add>' + icon('plus', 16) + '<span>Thêm mặt hàng khác</span></button>' +
        '<small class="oc-hide-xs">Có thể gửi báo giá nhiều món trong 1 lần</small></div></div>' +
        fieldHtml({ name: 'address', label: 'Khu vực nhận hàng / Địa chỉ', icon: 'mapPin', placeholder: 'Ví dụ: Cầu Giấy, Hà Nội...', value: s.values.address, autocomplete: 'street-address' }) +
        fieldHtml({ name: 'notes', textarea: true, label: 'Ghi chú thêm (nếu có)', icon: 'note', placeholder: 'Yêu cầu giờ giao, quy cách sơ chế, thùng xốp đá gel...', value: s.values.notes }) +
        '<p class="oc-error" data-oc-error hidden></p>' +
        '<button type="submit" class="oc-btn oc-btn-primary oc-btn-block oc-btn-lg"' + (s.submitting ? ' disabled' : '') + '>' +
        (s.submitting ? icon('loader', 16, 'oc-spin') + '<span>Đang gửi yêu cầu...</span>' : icon('arrowRight', 16) + '<span>Gửi Yêu Cầu Báo Giá</span>') +
        '</button></form>';
    }
    html += '</div></div></div></div>';
    quote.innerHTML = html;
  }

  // Giữ lại dữ liệu đang nhập trước khi vẽ lại form
  function syncQuoteInputs() {
    var form = quote.querySelector('form');
    if (!form) return;
    ['fullName', 'phone', 'address', 'notes'].forEach(function (name) {
      if (form.elements[name]) quoteState.values[name] = form.elements[name].value;
    });
    quoteState.rows.forEach(function (row, i) {
      var pInput = quote.querySelector('[data-oc-row-product="' + i + '"]');
      var sInput = quote.querySelector('[data-oc-row-spec="' + i + '"]');
      if (pInput) row.product = pInput.value;
      if (sInput) row.spec = sInput.value;
    });
  }

  function openQuote(product, source) {
    dismissToast();
    loadCatalog();
    quoteState = {
      product: product || null,
      source: source || 'quick_quote_modal',
      rows: [newRow(product)],
      values: {},
      submitting: false,
      success: false,
      code: '',
      phone: ''
    };
    renderQuote();
    showLayer(quote, closeQuote);
    trackEvent('open_quote_modal', { productId: product ? product.id : '', sourceLocation: quoteState.source });
  }

  function closeQuote() {
    if (quoteState && quoteState.submitting) return;
    hideLayer(quote);
  }

  // Gợi ý sản phẩm khi gõ tên
  var acState = { row: -1, index: -1, list: [] };

  function renderSuggestions(rowIndex) {
    var box = quote.querySelector('[data-oc-ac="' + rowIndex + '"]');
    var input = quote.querySelector('[data-oc-row-product="' + rowIndex + '"]');
    if (!box || !input) return;
    var keyword = input.value.trim();
    var source = catalog || [];
    var list = keyword
      ? source.filter(function (p) {
        return matchSearch(p.name, keyword) || matchSearch(p.categoryName, keyword) || matchSearch(p.id, keyword);
      }).slice(0, 7)
      : source.slice(0, 6);
    acState = { row: rowIndex, index: -1, list: list };
    if (source.length === 0) {
      box.hidden = true;
      return;
    }
    box.innerHTML = '<div class="oc-ac-head"><span>' + (keyword ? 'Gợi ý theo "' + escapeHtml(keyword) + '"' : 'Sản phẩm phổ biến') + '</span><span>' + list.length + ' kết quả</span></div>' +
      (list.length > 0 ? list.map(function (p, i) {
        return '<button type="button" class="oc-ac-item" data-oc-ac-pick="' + i + '">' + imgTag(p.image, p.name, '') +
          '<span class="oc-ac-text"><span class="oc-ac-name">' + escapeHtml(p.name) + '</span>' +
          '<span class="oc-ac-meta">' + (p.categoryName ? '<span class="oc-chip">' + escapeHtml(p.categoryName) + '</span>' : '') +
          (p.specSummary ? '<span>• ' + escapeHtml(p.specSummary) + '</span>' : '') + '</span></span></button>';
      }).join('') : '<div class="oc-ac-empty"><strong>Chưa có sẵn "' + escapeHtml(keyword) + '" trong danh mục</strong>' +
        '<span>Bạn cứ yên tâm nhập, chúng tôi sẽ liên hệ báo giá riêng!</span></div>');
    box.hidden = false;
  }

  function hideSuggestions() {
    quote.querySelectorAll('[data-oc-ac]').forEach(function (box) {
      box.hidden = true;
    });
    acState = { row: -1, index: -1, list: [] };
  }

  function pickSuggestion(i) {
    var p = acState.list[i];
    var row = acState.row;
    if (!p || row < 0) return;
    var pInput = quote.querySelector('[data-oc-row-product="' + row + '"]');
    var sInput = quote.querySelector('[data-oc-row-spec="' + row + '"]');
    if (pInput) pInput.value = p.name + (p.id ? ' (' + p.id + ')' : '');
    if (sInput && !sInput.value.trim() && p.specSummary) sInput.value = p.specSummary;
    hideSuggestions();
  }

  function highlightSuggestion() {
    var box = quote.querySelector('[data-oc-ac="' + acState.row + '"]');
    if (!box) return;
    box.querySelectorAll('[data-oc-ac-pick]').forEach(function (btn, i) {
      btn.classList.toggle('is-active', i === acState.index);
    });
  }

  quote.addEventListener('focusin', function (e) {
    var input = e.target.closest('[data-oc-row-product]');
    if (input) renderSuggestions(parseInt(input.getAttribute('data-oc-row-product'), 10));
  });

  quote.addEventListener('input', function (e) {
    var input = e.target.closest('[data-oc-row-product]');
    if (input) renderSuggestions(parseInt(input.getAttribute('data-oc-row-product'), 10));
  });

  quote.addEventListener('keydown', function (e) {
    var input = e.target.closest('[data-oc-row-product]');
    if (!input || acState.list.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      acState.index = acState.index < acState.list.length - 1 ? acState.index + 1 : 0;
      highlightSuggestion();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      acState.index = acState.index > 0 ? acState.index - 1 : acState.list.length - 1;
      highlightSuggestion();
    } else if (e.key === 'Enter' && acState.index >= 0) {
      e.preventDefault();
      pickSuggestion(acState.index);
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      hideSuggestions();
    }
  });

  quote.addEventListener('mousedown', function (e) {
    if (e.target.closest('[data-oc-ac-pick]')) e.preventDefault(); // giữ focus ở ô nhập
  });

  quote.addEventListener('click', function (e) {
    if (!e.target.closest('.oc-ac')) hideSuggestions();
    var pick = e.target.closest('[data-oc-ac-pick]');
    if (pick) {
      pickSuggestion(parseInt(pick.getAttribute('data-oc-ac-pick'), 10));
      return;
    }
    if (e.target.closest('[data-oc-close-quote]')) {
      closeQuote();
    } else if (e.target.closest('[data-oc-quote-to-cart]')) {
      var product = quoteState.product;
      closeQuote();
      if (product) showToast(addToCart(product, 1), 1);
    } else if (e.target.closest('[data-oc-chat]')) {
      closeQuote();
      trackEvent('click_live_chat', { sourceLocation: 'quick_quote_modal' });
      var chatBtn = document.querySelector('[data-ocop-chat]');
      if (chatBtn) chatBtn.click();
    } else if (e.target.closest('[data-oc-track-call]')) {
      trackEvent('click_call_hotline', { sourceLocation: 'quick_quote_modal' });
    } else if (e.target.closest('[data-oc-row-add]')) {
      syncQuoteInputs();
      quoteState.rows.push(newRow(null));
      renderQuote();
      var last = quote.querySelector('[data-oc-row-product="' + (quoteState.rows.length - 1) + '"]');
      if (last) last.focus();
    } else if (e.target.closest('[data-oc-row-remove]')) {
      syncQuoteInputs();
      var idx = parseInt(e.target.closest('[data-oc-row-remove]').getAttribute('data-oc-row-remove'), 10);
      quoteState.rows.splice(idx, 1);
      if (quoteState.rows.length === 0) quoteState.rows.push(newRow(null));
      renderQuote();
    } else if (e.target.closest('[data-oc-quote-reset]')) {
      quoteState.success = false;
      quoteState.values = {};
      quoteState.rows = [newRow(null)];
      renderQuote();
    }
  });

  quote.addEventListener('submit', function (e) {
    e.preventDefault();
    var form = e.target;
    syncQuoteInputs();
    hideSuggestions();
    var v = quoteState.values;
    var fullName = (v.fullName || '').trim();
    var phone = (v.phone || '').trim();
    showError(form, '');
    if (!fullName) return showError(form, 'Vui lòng nhập Họ và tên.');
    if (!phone || phone.length < 8) return showError(form, 'Vui lòng nhập Số điện thoại hoặc Zalo chính xác để nhận báo giá.');
    var rows = quoteState.rows.filter(function (r) { return r.product.trim(); });
    if (rows.length === 0) return showError(form, 'Vui lòng nhập ít nhất một sản phẩm cần báo giá.');

    var productText = rows.length === 1
      ? rows[0].product.trim()
      : rows.map(function (r, i) { return (i + 1) + '. ' + r.product.trim(); }).join(' | ');
    var specText = rows.length === 1
      ? (rows[0].spec.trim() || 'Tư vấn theo nhu cầu')
      : rows.map(function (r, i) { return (i + 1) + '. ' + (r.spec.trim() || 'Tư vấn theo nhu cầu'); }).join(' | ');
    var notes = (v.notes || '').trim();
    quoteState.code = newCode();
    specText = 'Mã yêu cầu: ' + quoteState.code + ' | ' + specText + (notes ? ' | Ghi chú: ' + notes : '');

    quoteState.submitting = true;
    renderQuote();
    sendToGoogleForm({
      fullName: fullName,
      phone: phone,
      product: productText,
      spec: specText,
      address: (v.address || '').trim() || 'Chưa ghi rõ'
    }).then(function () {
      trackEvent('submit_quote_request', {
        quoteCode: quoteState.code,
        productId: quoteState.product ? quoteState.product.id : '',
        productName: productText,
        sourceLocation: quoteState.source
      });
      quoteState.submitting = false;
      quoteState.success = true;
      quoteState.phone = phone;
      renderQuote();
    });
  });

  // ---------- Nút trong trang ----------
  function readQty(el) {
    var selector = el.getAttribute('data-ocop-qty');
    if (!selector) return 1;
    var input = document.querySelector(selector);
    var qty = input ? parseFloat(String(input.value).replace(',', '.')) : 1;
    if (!(qty > 0)) {
      window.alert('Số lượng phải lớn hơn 0');
      if (input) input.focus();
      return 0;
    }
    return qty;
  }

  function readNote(el) {
    var selector = el.getAttribute('data-ocop-note');
    var input = selector ? document.querySelector(selector) : null;
    return input ? input.value.trim() : '';
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-ocop-add], [data-ocop-buy], [data-ocop-quote], [data-ocop-cart-open]');
    if (!el || root.contains(el)) return;
    e.preventDefault();
    var qty, product;
    if (el.hasAttribute('data-ocop-cart-open')) {
      openCart();
    } else if (el.hasAttribute('data-ocop-add')) {
      product = parseProduct(el.getAttribute('data-ocop-add'));
      qty = readQty(el);
      if (!product || !qty) return;
      var record = addToCart(product, qty, readNote(el));
      el.classList.remove('is-added');
      void el.offsetWidth;
      el.classList.add('is-added');
      showToast(record, qty);
    } else if (el.hasAttribute('data-ocop-buy')) {
      product = parseProduct(el.getAttribute('data-ocop-buy'));
      qty = readQty(el);
      if (!product || !qty) return;
      addToCart(product, qty, readNote(el));
      trackEvent('click_buy_now', { productId: product.id, productName: product.name, quantity: qty });
      openCheckout();
    } else {
      openQuote(parseProduct(el.getAttribute('data-ocop-quote')), el.getAttribute('data-ocop-source') || 'product_card_contact_button');
    }
  });

  // Đồng bộ giỏ khi mở nhiều tab
  window.addEventListener('storage', function (e) {
    if (e.key !== STORAGE_KEY) return;
    try {
      var next = JSON.parse(e.newValue || '[]');
      items = Array.isArray(next) ? next : [];
    } catch (err) {
      items = [];
    }
    renderBadges();
    if (drawerOpen) renderDrawer();
  });

  function init() {
    document.body.appendChild(root);
    renderBadges();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.OcopCart = {
    open: openCart,
    openCheckout: openCheckout,
    openQuote: openQuote,
    add: addToCart,
    items: function () { return items.slice(); }
  };
})();

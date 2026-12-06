const state = {
    items: [],
    addons: [],
    selectedCategory: "Все",
    selectedItemId: null,
    selectedSize: "M",
    selectedAddonIds: new Set()
};

const els = {
    statusText: document.getElementById("statusText"),
    ordersCount: document.getElementById("ordersCount"),
    categoryFilters: document.getElementById("categoryFilters"),
    menuGrid: document.getElementById("menuGrid"),
    sizeGroup: document.getElementById("sizeGroup"),
    addonsList: document.getElementById("addonsList"),
    previewCategory: document.getElementById("previewCategory"),
    cupVisual: document.getElementById("cupVisual"),
    cupSizeLabel: document.getElementById("cupSizeLabel"),
    cupAddonsDots: document.getElementById("cupAddonsDots"),
    previewTitle: document.getElementById("previewTitle"),
    previewAddons: document.getElementById("previewAddons"),
    previewCalories: document.getElementById("previewCalories"),
    kcalFill: document.getElementById("kcalFill"),
    previewPrice: document.getElementById("previewPrice"),
    orderForm: document.getElementById("orderForm"),
    customerName: document.getElementById("customerName"),
    orderMessage: document.getElementById("orderMessage"),
    ordersList: document.getElementById("ordersList"),
    refreshOrdersBtn: document.getElementById("refreshOrdersBtn"),
    toast: document.getElementById("toast")
};

let toastTimer, calcSeq = 0;

const esc = s => String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const setStatus = text => { els.statusText.textContent = text; };

function showToast(text) {
    els.toast.textContent = text;
    els.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove("show"), 3000);
}

async function apiJson(url, body) {
    const res = await fetch(url, body ? {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
    } : undefined);
    const data = await res.json().catch(() => null);
    return { ok: res.ok, data };
}

function updateCupVisual() {
    const item = state.items.find(x => x.id === state.selectedItemId);
    const cat = item?.category;
    const theme = cat === "Матча" ? "matcha" : cat === "Выпечка" ? "pastry" : "coffee";

    els.cupVisual.className = `cup-visual size-${state.selectedSize} theme-${theme}`;
    els.cupSizeLabel.textContent = state.selectedSize;
    els.previewCategory.textContent = cat ?? "Кофе";
    els.cupAddonsDots.innerHTML = Array.from(state.selectedAddonIds, () => "<i></i>").join("");
}

function renderMenu() {
    const list = state.selectedCategory === "Все"
        ? state.items
        : state.items.filter(x => x.category === state.selectedCategory);

    els.menuGrid.innerHTML = list.map(item => {
        const cls = item.category === "Матча" ? "matcha" : item.category === "Выпечка" ? "pastry" : "coffee";
        return `
      <button type="button" class="menu-card ${item.id === state.selectedItemId ? "selected" : ""}" data-id="${item.id}">
        <div>
          <div class="menu-card-badges">
            <span class="cat-tag ${cls}">${esc(item.category)}</span>
            <span class="check-circle">✓</span>
          </div>
          <div class="menu-card-name">${esc(item.name)}</div>
          <p class="menu-card-desc">${esc(item.description)}</p>
        </div>
        <div class="menu-card-foot">
          <span class="menu-price">${item.basePrice} ₽</span>
          <span class="menu-kcal">${item.baseCalories} ккал</span>
        </div>
      </button>`;
    }).join("");
}

function renderAddons() {
    els.addonsList.innerHTML = state.addons.map(a => {
        const checked = state.selectedAddonIds.has(a.id);
        return `
      <label class="addon-item ${checked ? "checked" : ""}">
        <span class="addon-left">
          <input type="checkbox" value="${a.id}" ${checked ? "checked" : ""} />
          <span>${esc(a.name)}</span>
        </span>
        <span class="addon-meta">${a.price > 0 ? `+${a.price} ₽` : "0 ₽"} • +${a.calories} ккал</span>
      </label>`;
    }).join("");
}

async function recalculateViaAjax() {
    if (!state.selectedItemId) return;
    const seq = ++calcSeq;
    setStatus("Пересчёт...");

    const { ok, data: calc } = await apiJson("/api/order/calculate", {
        menuItemId: state.selectedItemId,
        size: state.selectedSize,
        addonIds: [...state.selectedAddonIds]
    });

    if (seq !== calcSeq) return;
    if (!ok || !calc) return setStatus("Ошибка расчёта");

    els.previewTitle.textContent = `${calc.itemName} (${calc.size})`;
    els.previewAddons.textContent = calc.addonNames.length ? calc.addonNames.join(" • ") : "Классический рецепт без добавок";
    els.previewCalories.textContent = `${calc.totalCalories} ккал`;
    els.kcalFill.style.width = `${Math.max(8, Math.min(100, Math.round((calc.totalCalories / 600) * 100)))}%`;
    els.previewPrice.textContent = `${calc.totalPrice} ₽`;
    els.previewPrice.classList.remove("bump");
    void els.previewPrice.offsetWidth;
    els.previewPrice.classList.add("bump");
    setStatus("Онлайн");
}

async function loadOrders() {
    const { ok, data: orders } = await apiJson("/api/orders");
    if (!ok || !Array.isArray(orders)) return;

    els.ordersCount.textContent = orders.length;
    els.ordersList.innerHTML = orders.length
        ? orders.map(o => `
        <div class="order-row">
          <div class="order-row-top">
            <span>#${o.id} • ${esc(o.customerName)}</span>
            <span class="order-badge">${o.totalPrice} ₽</span>
          </div>
          <div class="order-row-sub">${esc(o.itemName)} (${o.size}) • ${esc(o.addonsSummary)} • ${o.createdAtLocal}</div>
        </div>`).join("")
        : `<p class="order-row-sub">Лента пуста — соберите первый напиток.</p>`;
}

els.menuGrid.addEventListener("click", async e => {
    const card = e.target.closest(".menu-card");
    if (!card) return;
    state.selectedItemId = Number(card.dataset.id);
    renderMenu();
    updateCupVisual();
    await recalculateViaAjax();
});

els.addonsList.addEventListener("change", async e => {
    const cb = e.target.closest("input[type='checkbox']");
    if (!cb) return;
    const id = Number(cb.value);
    cb.checked ? state.selectedAddonIds.add(id) : state.selectedAddonIds.delete(id);
    cb.closest(".addon-item")?.classList.toggle("checked", cb.checked);
    updateCupVisual();
    await recalculateViaAjax();
});

els.categoryFilters.addEventListener("click", e => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    els.categoryFilters.querySelectorAll(".chip").forEach(b => b.classList.toggle("active", b === btn));
    state.selectedCategory = btn.dataset.category;
    renderMenu();
});

els.sizeGroup.addEventListener("click", async e => {
    const btn = e.target.closest(".size-btn");
    if (!btn) return;
    els.sizeGroup.querySelectorAll(".size-btn").forEach(b => b.classList.toggle("active", b === btn));
    state.selectedSize = btn.dataset.size;
    updateCupVisual();
    await recalculateViaAjax();
});

els.orderForm.addEventListener("submit", async e => {
    e.preventDefault();
    const customerName = els.customerName.value.trim();
    if (!customerName) return;

    els.orderMessage.textContent = "";
    els.orderMessage.className = "form-msg";

    const { ok, data } = await apiJson("/api/orders", {
        customerName,
        menuItemId: state.selectedItemId,
        size: state.selectedSize,
        addonIds: [...state.selectedAddonIds]
    });

    if (!ok) {
        els.orderMessage.textContent = data?.error || "Не удалось оформить заказ";
        els.orderMessage.classList.add("err");
        return;
    }

    els.customerName.value = "";
    els.orderMessage.textContent = `Заказ #${data.id} передан бариста`;
    els.orderMessage.classList.add("ok");
    showToast(`Заказ #${data.id} принят в работу`);
    await loadOrders();
});

els.refreshOrdersBtn.addEventListener("click", async () => {
    await loadOrders();
    showToast("Лента заказов обновлена");
});

(async function init() {
    setStatus("Загрузка меню...");
    const { ok, data } = await apiJson("/api/catalog");
    if (!ok || !data) return setStatus("Ошибка загрузки");

    state.items = data.items ?? [];
    state.addons = data.addons ?? [];
    state.selectedItemId = state.items[0]?.id ?? null;

    renderMenu();
    renderAddons();
    updateCupVisual();
    await recalculateViaAjax();
    await loadOrders();
    setStatus("Онлайн");
})();
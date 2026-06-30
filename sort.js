/* ==========================================================================
   SORTING LOGIC MODULE (ROBUST / SAFE)
   ========================================================================== */
(function () {
    const LOCAL_RANK = {
        Common: 1,
        Uncommon: 2,
        Rare: 3,
        Epic: 4,
        Legendary: 5,
        Mythic: 6,
        Super: 7,
        Divine: 8,
        Prismatic: 9
    };

    const getNow = () => Math.floor(Date.now() / 1000);

    function getTab() {
        return window.TAB ||
            (document.getElementById('tabGears')?.classList.contains('active') ? 'gears' :
            document.getElementById('tabWeather')?.classList.contains('active') ? 'weather' :
            document.getElementById('tabPets')?.classList.contains('active') ? 'pets' : 'seeds');
    }

    function getDataList(tab) {
        const data = window.DATA || {};
        return Array.isArray(data[tab]) ? data[tab] : [];
    }

    function getInStock(item) {
        if (!window.evalItem) return 0;
        const ev = window.evalItem(item);
        return ev && ev.cur && ev.cur.q > 0 ? 1 : 0;
    }

    function sortItems(items, mode) {
        const sorted = items.slice();

        if (mode === 'instock') {
            sorted.sort((a, b) => {
                const stockDiff = getInStock(b) - getInStock(a);
                if (stockDiff !== 0) return stockDiff;
                const rankDiff = (LOCAL_RANK[a.rarity] || 99) - (LOCAL_RANK[b.rarity] || 99);
                if (rankDiff !== 0) return rankDiff;
                return (a.price || 0) - (b.price || 0);
            });
            return sorted;
        }

        if (mode === 'rarity-asc') {
            sorted.sort((a, b) =>
                ((LOCAL_RANK[a.rarity] || 99) - (LOCAL_RANK[b.rarity] || 99)) ||
                ((a.price || 0) - (b.price || 0))
            );
            return sorted;
        }

        if (mode === 'rarity-desc') {
            sorted.sort((a, b) =>
                ((LOCAL_RANK[b.rarity] || 99) - (LOCAL_RANK[a.rarity] || 99)) ||
                ((b.price || 0) - (a.price || 0))
            );
            return sorted;
        }

        if (mode === 'price-asc') {
            sorted.sort((a, b) =>
                ((a.price || 0) - (b.price || 0)) ||
                ((LOCAL_RANK[a.rarity] || 99) - (LOCAL_RANK[b.rarity] || 99))
            );
            return sorted;
        }

        if (mode === 'price-desc') {
            sorted.sort((a, b) =>
                ((b.price || 0) - (a.price || 0)) ||
                ((LOCAL_RANK[b.rarity] || 99) - (LOCAL_RANK[a.rarity] || 99))
            );
            return sorted;
        }

        // default
        sorted.sort((a, b) =>
            ((LOCAL_RANK[a.rarity] || 99) - (LOCAL_RANK[b.rarity] || 99)) ||
            ((a.price || 0) - (b.price || 0))
        );
        return sorted;
    }

    function updateStockHighlights() {
        document.querySelectorAll('#rows .row').forEach((row, idx) => {
            const item = window.mySortedView?.[idx];
            if (!item) return;
            row.classList.toggle('in-stock-highlight', getInStock(item) > 0);
        });
    }

    window.mySortedView = [];
    window.myLastWindow = 0;

    const originalRender = window.render;
    window.render = function () {
        const tab = getTab();

        if (originalRender) originalRender();

        if (tab !== 'seeds' && tab !== 'gears') return;
        if (!window.buildRow) return;

        const sortSelect = document.getElementById('sortSelect');
        const sortMode = sortSelect ? sortSelect.value : 'default';
        const list = getDataList(tab);
        const rows = document.getElementById('rows');
        const empty = document.getElementById('empty');
        if (!rows) return;

        const sorted = sortItems(list, sortMode);
        window.mySortedView = sorted;

        rows.innerHTML = '';
        if (!sorted.length) {
            if (empty) empty.classList.remove('hidden');
            return;
        }
        if (empty) empty.classList.add('hidden');

        sorted.forEach(item => rows.appendChild(window.buildRow(item)));
        updateStockHighlights();
    };

    const originalTickCards = window.tickCards;
    window.tickCards = function () {
        const tab = getTab();

        if (tab === 'weather' || tab === 'pets') {
            if (originalTickCards) originalTickCards();
            return;
        }

        const period = window.PERIOD || window.DATA?.period || 300;
        const currentWindow = Math.floor(getNow() / period);
        if (currentWindow !== window.myLastWindow) {
            window.myLastWindow = currentWindow;
            window.render();
            return;
        }

        document.querySelectorAll('#rows .row').forEach((el, idx) => {
            const item = window.mySortedView?.[idx];
            if (!item || !window.evalItem || !window.shortDur) return;
            const ev = window.evalItem(item);
            const cd = el.querySelector('.cd');
            if (cd && ev?.nxt) cd.textContent = window.shortDur(ev.nxt.t - getNow());
        });
    };

    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect) {
        sortSelect.addEventListener('change', () => window.render());
    }
})();

const hookRegionSorter = () => {
    const regionSelect = document.getElementById('region-filter');
    if (regionSelect) {
        regionSelect.addEventListener('change', () => {
            const selectedRegion = regionSelect.value;
            const url = new URL(window.location.href);

            if (selectedRegion && selectedRegion !== 'all') {
                url.searchParams.set('region', selectedRegion);
            } else {
                url.searchParams.delete('region');
            }
            
            window.location.href = url.toString();
        });
    }
};

const hookSeasonSorter = () => {
    const seasonSelect = document.getElementById('season-filter');
    if (seasonSelect) {
        seasonSelect.addEventListener('change', () => {
            const selectedSeason = seasonSelect.value;
            const url = new URL(window.location.href);

            if (selectedSeason && selectedSeason !== 'all') {
                url.searchParams.set('season', selectedSeason);
            } else {
                url.searchParams.delete('season');
            }
            
            window.location.href = url.toString();
        });
    }
};

const hookTrainsCatalog = () => {
    const listEl = document.getElementById('trains-list');
    const templateEl = document.getElementById('train-card-template');
    const loadingEl = document.getElementById('trains-loading');
    const errorEl = document.getElementById('trains-error');
    const emptyEl = document.getElementById('trains-empty');
    const paginationEl = document.getElementById('trains-pagination');
    const prevBtn = document.getElementById('prev-page-btn');
    const nextBtn = document.getElementById('next-page-btn');
    const pageIndicator = document.getElementById('page-indicator');

    const controlsForm = document.getElementById('trains-controls-form');
    const searchInput = document.getElementById('trains-search');
    const typeSelect = document.getElementById('trains-type-filter');
    const powerSelect = document.getElementById('trains-power-filter');
    const sortSelect = document.getElementById('trains-sort');
    const resetBtn = document.getElementById('trains-reset-btn');

    if (!listEl || !templateEl) {
        return;
    }

    let currentPage = 1;
    const limit = 10;

    const updatePagination = (pagination) => {
        if (!paginationEl) return;

        const { page, totalPages, hasPreviousPage, hasNextPage, totalItems } = pagination;
        currentPage = page;

        if (totalItems === 0) {
            paginationEl.hidden = true;
            return;
        }

        paginationEl.hidden = false;
        if (pageIndicator) {
            pageIndicator.textContent = `Page ${page} of ${Math.max(1, totalPages)}`;
        }
        if (prevBtn) {
            prevBtn.disabled = !hasPreviousPage;
        }
        if (nextBtn) {
            nextBtn.disabled = !hasNextPage;
        }
    };

    const loadTrains = async (page = 1) => {
        if (loadingEl) loadingEl.hidden = false;
        if (errorEl) errorEl.hidden = true;
        if (emptyEl) emptyEl.hidden = true;

        try {
            const params = new URLSearchParams({ page, limit });

            const search = searchInput ? searchInput.value.trim() : '';
            const type = typeSelect ? typeSelect.value.trim() : '';
            const powerSource = powerSelect ? powerSelect.value.trim() : '';
            const sort = sortSelect ? sortSelect.value.trim() : 'name';

            if (search) params.set('search', search);
            if (type) params.set('type', type);
            if (powerSource) params.set('powerSource', powerSource);
            if (sort) params.set('sort', sort);


            const response = await fetch(`/api/trains?${params.toString()}`);
            if (!response.ok) {
                throw new Error(`Failed to load trains (${response.status})`);
            }

            const payload = await response.json();
            const trains = payload.data || [];
            const pagination = payload.pagination || {
                page: 1,
                totalPages: 1,
                totalItems: trains.length,
                hasPreviousPage: false,
                hasNextPage: false
            };

            const fragment = document.createDocumentFragment();

            trains.forEach((train) => {
                const card = templateEl.content.cloneNode(true);
                const imageEl = card.querySelector('[data-field="image"]');

                imageEl.src = train.imageUrl;
                imageEl.alt = train.imageAlt || `${train.name} train`;

                card.querySelector('[data-field="name"]').textContent = train.name;
                card.querySelector('[data-field="operator"]').textContent = train.operator;
                card.querySelector('[data-field="type"]').textContent = train.type;
                card.querySelector('[data-field="speed"]').textContent = `${train.maxSpeedKmh} km/h`;
                card.querySelector('[data-field="seats"]').textContent = `${train.capacity} seats`;
                card.querySelector('[data-field="power"]').textContent = train.powerSource;
                card.querySelector('[data-field="description"]').textContent = train.description;
                card.querySelector('[data-field="best-for"]').textContent = train.bestFor;

                fragment.appendChild(card);
            });

            listEl.replaceChildren(fragment);

            if (emptyEl) {
                emptyEl.hidden = trains.length > 0;
            }

            updatePagination(pagination);
        } catch (error) {
            listEl.replaceChildren();
            if (paginationEl) paginationEl.hidden = true;
            if (errorEl) {
                errorEl.hidden = false;
                errorEl.textContent = 'Unable to load trains right now. Please try again in a moment.';
            }
        } finally {
            if (loadingEl) loadingEl.hidden = true;
        }
    };


    if (controlsForm) {
        controlsForm.addEventListener('submit', (event) => {
            event.preventDefault();
            loadTrains(1);
        });
    }

    if (typeSelect) {
        typeSelect.addEventListener('change', () => loadTrains(1));
    }

    if (powerSelect) {
        powerSelect.addEventListener('change', () => loadTrains(1));
    }

    if (sortSelect) {
        sortSelect.addEventListener('change', () => loadTrains(1));
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            if (searchInput) searchInput.value = '';
            if (typeSelect) typeSelect.value = '';
            if (powerSelect) powerSelect.value = '';
            if (sortSelect) sortSelect.value = 'name';
            loadTrains(1);
        });
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            if (!prevBtn.disabled && currentPage > 1) {
                loadTrains(currentPage - 1);
            }
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            if (!nextBtn.disabled) {
                loadTrains(currentPage + 1);
            }
        });
    }

    loadTrains(1);
};

document.addEventListener('DOMContentLoaded', () => {
    hookRegionSorter();
    hookSeasonSorter();
    hookTrainsCatalog();
});
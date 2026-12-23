const calendarBody = document.getElementById('calendar-body');
const calendarCards = document.getElementById('calendar-cards');
const calendarTable = document.getElementById('calendar-table');

const btnFilter = document.getElementById('btn-filter');
const filterOptions = document.getElementById('filter-options');
const filterLabel = document.getElementById('filter-label');

let calendarEvents = [];
let calendarTooltipId = 0;

const calendarRoles = {
    candidates: 'Candidats',
    trainers: 'Formateurs',
    experts: 'Experts',
    council: 'Conseil',
    management: 'Management'
};

// Ouverture et fermeture du filtre
btnFilter.addEventListener('click', () => {
    filterOptions.hidden = !filterOptions.hidden;

    btnFilter.setAttribute(
        'aria-expanded',
        String(!filterOptions.hidden)
    );
});

// Modification des filtres
filterOptions.addEventListener('change', applyCalendarFilter);

// Fermeture lors d'un clic extérieur
document.addEventListener('click', event => {
    if (!event.target.closest('.calendar-filter')) {
        filterOptions.hidden = true;
        btnFilter.setAttribute('aria-expanded', 'false');
    }
});

function applyCalendarFilter() {

    const selectedRoles = Array.from(
        filterOptions.querySelectorAll('input:checked')
    ).map(input => input.value);

    const filteredEvents = calendarEvents.filter(event =>
        selectedRoles.length === 0 ||
        selectedRoles.some(role => event[role] === true ||
            (role === 'management' && event.council === true))
    );

    // Actualisation des deux modes d'affichage
    renderTable(filteredEvents);
    renderCards(filteredEvents);

    // Actualisation du texte du bouton
    filterLabel.textContent = selectedRoles.length === 0
        ? 'Tous'
        : selectedRoles.map(role => calendarRoles[role]).join(', ');

    btnFilter.classList.toggle(
        'filter-active',
        selectedRoles.length > 0
    );
}

// Création d'un élément HTML
function createCalendarElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;

    return element;
}

// Formatage des dates
function formatCalendarDate(date, options) {
    return new Intl.DateTimeFormat('fr-FR', {
        ...options,
        timeZone: 'UTC'
    }).format(new Date(date + 'T00:00:00Z'));
}

// Première lettre en majuscule
function capitalize(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
}

// Formatage de l'heure, sans durée par défaut
function formatEventTime(event) {
    return event.time ? (event.endTime ? `${event.time} – ${event.endTime}` : event.time) : '';
}

// Formatage de la date d'un événement
function formatEventDate(event) {
    const full = {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
    };

    let date = formatCalendarDate(event.startDate, full);

    if (event.endDate) {
        const startOptions =
            event.startDate.slice(0, 4) === event.endDate.slice(0, 4)
                ? { day: '2-digit', month: 'long' }
                : full;

        date = formatCalendarDate(event.startDate, startOptions)
            + ' - '
            + formatCalendarDate(event.endDate, full);
    }

    return event.provisional ? `(${date})` : date;
}

// Numéro de semaine ISO 8601 (calcul en UTC)
function getISOWeek(date) {
    const day = new Date(date + 'T00:00:00Z');
    day.setUTCDate(day.getUTCDate() + 4 - (day.getUTCDay() || 7));
    const year = day.getUTCFullYear();
    const yearStart = new Date(Date.UTC(year, 0, 1));
    const week = Math.ceil(((day - yearStart) / 86400000 + 1) / 7);
    return { year, week };
}

function formatEventWeek(event) {
    const start = getISOWeek(event.startDate);
    const end = getISOWeek(event.endDate || event.startDate);
    const label = week => String(week).padStart(2, '0');
    return start.year === end.year && start.week === end.week
        ? `S${label(start.week)}`
        : `S${label(start.week)}–${label(end.week)}`;
}

// Création du lien vers le lieu
function createLocationLink(event) {
    const link = document.createElement('a');

    link.href = event.locationUrl;
    link.textContent = event.location;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';

    return link;
}

// Création d'une cellule du tableau
function addCalendarCell(row, value, className) {
    const cell = row.insertCell();

    cell.textContent = value;

    if (className) cell.className = className;

    return cell;
}

// Affichage sous forme de tableau
function renderTable(events) {
    calendarBody.replaceChildren();

    for (const event of events) {
        const row = calendarBody.insertRow();

        const day = formatCalendarDate(event.startDate, {
            weekday: 'long'
        });

        addCalendarCell(row, formatEventDate(event));
        addCalendarCell(row, event.endDate ? '-' : capitalize(day));
        addCalendarCell(row, formatEventTime(event) || '-');
        addCalendarCell(row, event.title);

        const locationCell = addCalendarCell(
            row,
            event.location || '-'
        );

        if (event.locationUrl) {
            const link = createLocationLink(event);

            link.id = 'email-link';

            locationCell.replaceChildren(link);
        }

        for (const role of Object.keys(calendarRoles)) {
            addCalendarCell(
                row,
                event[role] ? '●' : '',
                event[role] ? 'checkbox-cell' : ''
            );
        }
    }
}

// Création d'une ligne d'information dans un pavé
function createCardInfo(icon, text) {
    const info = createCalendarElement(
        'div',
        'calendar-card-info'
    );

    const iconElement = createCalendarElement('i', icon);
    iconElement.setAttribute('aria-hidden', 'true');

    info.appendChild(iconElement);
    info.appendChild(createCalendarElement('span', '', text));

    return info;
}

// Vérification si un événement est terminé
function isEventCompleted(event) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const endDate = event.endDate || event.startDate;
    const eventDate = new Date(endDate + 'T00:00:00');

    return eventDate < today;
}

// Création d'un pavé
function createCalendarCard(event) {
    const card = createCalendarElement(
        'article',
        'calendar-card'
    );

    // Événement terminé
    if (isEventCompleted(event)) {
        card.classList.add('completed');
    }

    // Date
    const dateRow = createCalendarElement('div', 'calendar-card-date');
    const trigger = createCalendarElement('span', 'calendar-date-trigger');
    trigger.tabIndex = 0;
    trigger.appendChild(createCalendarElement('span', '', formatEventDate(event)));

    const weekday = date => capitalize(formatCalendarDate(date, { weekday: 'long' }));
    const dayLabel = event.endDate && event.endDate !== event.startDate
        ? `${weekday(event.startDate)} – ${weekday(event.endDate)}`
        : weekday(event.startDate);
    const weekLabel = formatEventWeek(event).slice(1);
    const tooltip = createCalendarElement('span', 'calendar-date-tooltip');
    tooltip.setAttribute('role', 'tooltip');
    tooltip.id = `calendar-date-tooltip-${++calendarTooltipId}`;
    tooltip.appendChild(createCalendarElement('span', '', dayLabel));
    tooltip.appendChild(createCalendarElement('span', '',
        `${weekLabel.includes('–') ? 'Semaines' : 'Semaine'} ${weekLabel}`));
    trigger.setAttribute('aria-describedby', tooltip.id);
    trigger.appendChild(tooltip);
    trigger.addEventListener('click', () => trigger.focus());
    trigger.addEventListener('keydown', e => {
        if (e.key === 'Escape') trigger.blur();
    });
    dateRow.appendChild(trigger);
    card.appendChild(dateRow);

    // Date provisoire
    if (event.provisional) {
        card.appendChild(createCalendarElement(
            'div',
            'calendar-provisional',
            'Date provisoire'
        ));
    }

    // Titre
    card.appendChild(createCalendarElement(
        'h3',
        'calendar-card-title',
        event.title
    ));

    // Heure
    if (event.time) {
        card.appendChild(createCardInfo(
            'far fa-clock',
            formatEventTime(event)
        ));
    }

    // Lieu
    if (event.location) {
        const location = createCardInfo(
            'fas fa-map-marker-alt',
            event.location
        );

        if (event.locationUrl) {
            location.lastElementChild.replaceWith(
                createLocationLink(event)
            );
        }

        card.appendChild(location);
    }

    // Badges des participants
    const badges = createCalendarElement(
        'div',
        'calendar-card-badges'
    );

    for (const [role, label] of Object.entries(calendarRoles)) {
        if (event[role]) {
            badges.appendChild(createCalendarElement(
                'span',
                `calendar-badge ${role}`,
                label
            ));
        }
    }

    card.appendChild(badges);

    return card;
}

// Affichage sous forme de pavés
function renderCards(events) {
    calendarCards.replaceChildren();

    let currentMonth = null;
    let grid = null;

    for (const event of events) {
        const month = event.startDate.slice(0, 7);

        // Création d'une nouvelle section mensuelle
        if (month !== currentMonth) {
            currentMonth = month;

            const section = createCalendarElement(
                'section',
                'calendar-month'
            );

            const monthTitle = formatCalendarDate(
                event.startDate,
                {
                    month: 'long',
                    year: 'numeric'
                }
            );

            section.appendChild(createCalendarElement(
                'h2',
                'calendar-month-title',
                capitalize(monthTitle)
            ));

            grid = createCalendarElement(
                'div',
                'calendar-grid'
            );

            section.appendChild(grid);
            calendarCards.appendChild(section);
        }

        grid.appendChild(createCalendarCard(event));
    }
}

// Changement du mode d'affichage
function setCalendarView(view) {
    const isCards = view !== 'table';

    calendarCards.hidden = !isCards;
    calendarTable.hidden = isCards;

}

// L'URL est l'unique source de vérité pour le mode d'affichage.
function updateCalendarView() {
    const url = new URL(window.location.href);
    setCalendarView(url.searchParams.get('view'));
}

function toggleCalendarView() {
    const url = new URL(window.location.href);

    if (url.searchParams.get('view') === 'table') {
        url.searchParams.delete('view');
    } else {
        url.searchParams.set('view', 'table');
    }

    history.replaceState(history.state, '', url);
    updateCalendarView();
}

// Chargement du calendrier
async function loadCalendar() {
    try {
        const response = await fetch('data/calendar.json', {
            cache: 'no-cache'
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const events = await response.json();

        // Tri chronologique
        events.sort((a, b) =>
            a.startDate.localeCompare(b.startDate)
        );

        // Génération des deux affichages
        calendarEvents = events;
        applyCalendarFilter();

    } catch (error) {
        console.error(
            'Erreur de chargement du calendrier :',
            error
        );

        const message = 'Impossible de charger le calendrier.';

        calendarCards.textContent = message;
        calendarBody.replaceChildren();

        const cell = calendarBody.insertRow().insertCell();

        cell.colSpan = 5 + Object.keys(calendarRoles).length;
        cell.textContent = message;
    }
}

// Raccourci caché : Ctrl + Alt + T
document.addEventListener('keydown', event => {
    if (!event.ctrlKey || !event.altKey || event.shiftKey || event.metaKey ||
        event.code !== 'KeyT' || event.repeat || event.isComposing ||
        event.getModifierState('AltGraph')) return;

    if (event.target instanceof Element &&
        event.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;

    event.preventDefault();
    toggleCalendarView();
});

window.addEventListener('popstate', updateCalendarView);

// Initialisation
updateCalendarView();
loadCalendar();

// Abonnement indépendant du filtre d'affichage
const subscribeDialog = document.getElementById('calendar-subscribe');
const subscribeGroup = document.getElementById('subscribe-group');
const subscribeUrl = document.getElementById('subscribe-url');
const subscribeStatus = document.getElementById('subscribe-status');

function updateSubscriptionUrl() {
    subscribeUrl.value = `https://www.experts-meca.ch/ics/${subscribeGroup.value}.ics`;
    subscribeStatus.textContent = '';
}

document.getElementById('btn-subscribe').addEventListener('click', () => {
    updateSubscriptionUrl();
    subscribeDialog.showModal();
    subscribeGroup.focus();
});

subscribeGroup.addEventListener('change', updateSubscriptionUrl);

document.getElementById('subscribe-copy').addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText(subscribeUrl.value);
        subscribeStatus.textContent = 'Lien copié !';
    } catch {
        subscribeUrl.focus();
        subscribeUrl.select();
        subscribeStatus.textContent = 'Copiez le lien sélectionné manuellement.';
    }
});

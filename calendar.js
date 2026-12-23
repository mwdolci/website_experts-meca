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
    dateRow.appendChild(createEventExportButton(event));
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


// Export individuel : mêmes conventions iCalendar que les flux d'abonnement.
function buildEventIcs(event) {
    if (!event.id) throw new Error('Identifiant manquant');
    const escape = value => String(value).replace(/\\/g, '\\\\')
        .replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
    const day = value => value.replace(/-/g, '');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const end = event.endDate || event.startDate;
    const local = (date, time) => day(date) + 'T' + time.replace(/:/g, '').padEnd(6, '0');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0',
        'PRODID:-//College Experts Meca//Calendrier//FR', 'CALSCALE:GREGORIAN',
        ...["BEGIN:VTIMEZONE", "TZID:Europe/Zurich", "BEGIN:DAYLIGHT", "DTSTART:19960331T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST", "END:DAYLIGHT", "BEGIN:STANDARD", "DTSTART:19961027T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET", "END:STANDARD", "END:VTIMEZONE"],
        'BEGIN:VEVENT', 'UID:' + escape(event.id) + '@college-experts', 'DTSTAMP:' + stamp];
    if (event.time) {
        lines.push('DTSTART;TZID=Europe/Zurich:' + local(event.startDate, event.time));
        if (event.endTime) lines.push('DTEND;TZID=Europe/Zurich:' + local(end, event.endTime));
    } else {
        const next = new Date(end + 'T00:00:00Z');
        next.setUTCDate(next.getUTCDate() + 1);
        lines.push('DTSTART;VALUE=DATE:' + day(event.startDate),
            'DTEND;VALUE=DATE:' + day(next.toISOString().slice(0, 10)), 'TRANSP:TRANSPARENT');
    }
    lines.push('SUMMARY:' + escape((event.provisional ? '[Provisoire] ' : '') + event.title),
        'STATUS:' + (event.provisional ? 'TENTATIVE' : 'CONFIRMED'));
    if (event.location) lines.push('LOCATION:' + escape(event.location));
    if (event.locationUrl) lines.push('DESCRIPTION:' + escape('Lieu : ' + event.locationUrl));
    lines.push('END:VEVENT', 'END:VCALENDAR');
    const encoder = new TextEncoder();
    const fold = line => {
        let result = '', count = 0;
        for (const char of line) {
            const size = encoder.encode(char).length;
            if (count + size > 75) { result += '\r\n '; count = 1; }
            result += char;
            count += size;
        }
        return result;
    };
    return lines.map(fold).join('\r\n') + '\r\n';
}

function createEventExportButton(event) {
    const button = createCalendarElement('button', 'calendar-event-export');
    button.type = 'button';
    button.title = 'Ajouter à mon calendrier';
    button.setAttribute('aria-label', button.title);
    const icon = createCalendarElement('i', 'far fa-calendar-plus');
    icon.setAttribute('aria-hidden', 'true');
    button.appendChild(icon);
    button.addEventListener('click', () => {
        try {
            const url = URL.createObjectURL(new Blob([buildEventIcs(event)], {type: 'text/calendar;charset=utf-8'}));
            const link = document.createElement('a');
            link.href = url;
            link.download = event.startDate + '-' + event.title.normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').slice(0, 80) + '.ics';
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 30000);
        } catch (error) {
            console.error(error);
            alert("Impossible d'exporter cet événement.");
        }
    });
    return button;
}

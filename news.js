const newsCards = document.getElementById('news-cards');

function createNewsElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

function createNewsCard(news) {
    const card = createNewsElement('article', 'news-card');
    card.id = news.id;
    const date = createNewsElement('time', 'news-card-date',
        new Date(news.date + 'T00:00:00').toLocaleDateString('fr-CH', {
            day: 'numeric', month: 'long', year: 'numeric'
        }));
    date.dateTime = news.date;
    card.append(date, createNewsElement('h3', 'news-card-title', news.title));
    if (news.image) {
        const img = createNewsElement('img', 'news-card-image');
        img.src = news.image;
        img.alt = news.title;
        img.loading = 'lazy';
        card.appendChild(img);
    } else if (news.embed) {
        const iframe = createNewsElement('iframe', 'news-card-embed');
        iframe.src = news.embed;
        iframe.title = news.title;
        iframe.loading = 'lazy';
        card.appendChild(iframe);
    }
    const summary = createNewsElement('p', 'news-card-text', news.summary);
    const content = createNewsElement('div', 'news-card-text');
    // HTML provenant exclusivement du fichier JSON maintenu par le site.
    content.innerHTML = news.contentHtml;
    content.id = news.id + '-content';
    const fullText = content.textContent.replace(/\s+/g, ' ').trim();
    if (fullText.length <= 220) {
        card.appendChild(content);
    } else {
        content.hidden = true;
        const toggle = createNewsElement('button', 'news-card-toggle', 'Lire la suite →');
        toggle.type = 'button';
        toggle.setAttribute('aria-controls', content.id);
        toggle.setAttribute('aria-expanded', 'false');
        toggle.addEventListener('click', () => {
            const expanded = content.hidden;
            content.hidden = !expanded;
            summary.hidden = expanded;
            toggle.textContent = expanded ? 'Réduire ↑' : 'Lire la suite →';
            toggle.setAttribute('aria-expanded', String(expanded));
        });
        card.append(summary, content, toggle);
    }
    return card;
}

function openNewsAnchor() {
    if (!location.hash) return;
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const card = document.getElementById(id);
    if (!card || !card.classList.contains('news-card')) return;
    const toggle = card.querySelector('.news-card-toggle');
    if (toggle && toggle.getAttribute('aria-expanded') === 'false') toggle.click();
    card.scrollIntoView({ block: 'start' });
}

async function loadNews() {
    try {
        const response = await fetch('data/news.json', { cache: 'no-cache' });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const news = await response.json();
        news.sort((a, b) => b.date.localeCompare(a.date));
        newsCards.replaceChildren(...news.map(createNewsCard));
        openNewsAnchor();
    } catch (error) {
        console.error('Chargement des actualités :', error);
        newsCards.textContent = 'Impossible de charger les actualités.';
    }
}
window.addEventListener('hashchange', openNewsAnchor);
loadNews();

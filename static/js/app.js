// JavaScript for BigQuery Release Notes Explorer

document.addEventListener('DOMContentLoaded', () => {
    // State Management
    let allReleases = []; // Original raw feed entries
    let parsedNotes = []; // Cleaned up and parsed individual updates
    let currentFilteredNotes = []; // Currently filtered active notes
    let bookmarks = JSON.parse(localStorage.getItem('bq_bookmarks') || '[]');
    let currentFilterType = 'all';
    let currentSort = 'newest';
    let searchQuery = '';
    let showBookmarksOnly = false;
    
    // DOM Elements
    const btnRefresh = document.getElementById('btn-refresh');
    const spinner = document.getElementById('spinner');
    const searchInput = document.getElementById('search-input');
    const btnClearSearch = document.getElementById('btn-clear-search');
    const filterBadges = document.querySelectorAll('.filter-badge');
    const sortSelect = document.getElementById('sort-select');
    const statsText = document.getElementById('stats-text');
    const btnExpandAll = document.getElementById('btn-expand-all');
    const btnCollapseAll = document.getElementById('btn-collapse-all');
    const btnExportCsv = document.getElementById('btn-export-csv');
    const releasesList = document.getElementById('releases-list');
    const skeletonFeed = document.getElementById('skeleton-feed');
    const emptyState = document.getElementById('empty-state');
    const btnResetFilters = document.getElementById('btn-reset-filters');
    const cacheIndicator = document.getElementById('cache-indicator');
    const cacheTime = document.getElementById('cache-time');
    const toastContainer = document.getElementById('toast-container');
    
    // Modal Elements
    const tweetModal = document.getElementById('tweet-modal');
    const modalClose = document.getElementById('modal-close');
    const tweetTextarea = document.getElementById('tweet-textarea');
    const linkPreview = document.getElementById('link-preview');
    const linkPreviewUrl = document.getElementById('link-preview-url');
    const charCount = document.getElementById('char-count');
    const charProgress = document.getElementById('char-progress');
    const btnCopyTweet = document.getElementById('btn-copy-tweet');
    const btnPostTweet = document.getElementById('btn-post-tweet');
    
    // Circular Progress Ring calculations
    const radius = 12;
    const circumference = 2 * Math.PI * radius;
    charProgress.style.strokeDasharray = `${circumference} ${circumference}`;
    charProgress.style.strokeDashoffset = circumference;

    // Initialize
    fetchReleases();
    setupEventListeners();

    // Setup Lucide icons on render
    function initIcons() {
        if (window.lucide) {
            window.lucide.createIcons();
        }
    }

    // Event Listeners Setup
    function setupEventListeners() {
        btnRefresh.addEventListener('click', () => fetchReleases(true));
        
        // Search Input
        searchInput.addEventListener('input', (e) => {
            searchQuery = e.target.value.toLowerCase().trim();
            btnClearSearch.style.display = searchQuery ? 'flex' : 'none';
            renderFilteredFeed();
        });
        
        btnClearSearch.addEventListener('click', () => {
            searchInput.value = '';
            searchQuery = '';
            btnClearSearch.style.display = 'none';
            renderFilteredFeed();
            searchInput.focus();
        });
        
        // Filter Badges
        filterBadges.forEach(badge => {
            badge.addEventListener('click', () => {
                filterBadges.forEach(b => b.classList.remove('active'));
                badge.classList.add('active');
                
                currentFilterType = badge.getAttribute('data-type');
                renderFilteredFeed();
            });
        });
        
        // Sort Select
        sortSelect.addEventListener('change', (e) => {
            currentSort = e.target.value;
            renderFilteredFeed();
        });
        
        // Expand / Collapse All
        btnExpandAll.addEventListener('click', () => toggleAllCollapse(false));
        btnCollapseAll.addEventListener('click', () => toggleAllCollapse(true));
        
        // Reset Filters Button
        btnResetFilters.addEventListener('click', () => {
            searchInput.value = '';
            searchQuery = '';
            btnClearSearch.style.display = 'none';
            
            filterBadges.forEach(b => b.classList.remove('active'));
            document.querySelector('.filter-badge[data-type="all"]').classList.add('active');
            currentFilterType = 'all';
            
            sortSelect.value = 'newest';
            currentSort = 'newest';
            
            renderFilteredFeed();
        });
        
        // Theme Toggler
        const themeToggleBtn = document.getElementById('theme-toggle');
        const iconSun = themeToggleBtn.querySelector('.icon-sun');
        const iconMoon = themeToggleBtn.querySelector('.icon-moon');
        
        // Apply theme on load
        const savedTheme = localStorage.getItem('bq_theme') || 'dark';
        if (savedTheme === 'light') {
            document.documentElement.classList.add('light-theme');
            iconSun.style.display = 'none';
            iconMoon.style.display = 'block';
        }
        
        themeToggleBtn.addEventListener('click', () => {
            const isLight = document.documentElement.classList.toggle('light-theme');
            localStorage.setItem('bq_theme', isLight ? 'light' : 'dark');
            
            if (isLight) {
                iconSun.style.display = 'none';
                iconMoon.style.display = 'block';
                showToast('Swapped to Light Theme', 'info');
            } else {
                iconSun.style.display = 'block';
                iconMoon.style.display = 'none';
                showToast('Swapped to Dark Theme', 'info');
            }
        });
        
        // Export CSV Button
        btnExportCsv.addEventListener('click', exportToCSV);
        
        // Modal Events
        modalClose.addEventListener('click', closeTweetModal);
        tweetModal.addEventListener('click', (e) => {
            if (e.target === tweetModal) closeTweetModal();
        });
        
        tweetTextarea.addEventListener('input', updateCharCount);
        
        btnCopyTweet.addEventListener('click', copyTweetText);
        btnPostTweet.addEventListener('click', postToTwitter);
    }

    // Fetch releases from API
    async function fetchReleases(forceRefresh = false) {
        setLoadingState(true);
        try {
            const url = `/api/releases${forceRefresh ? '?refresh=true' : ''}`;
            const response = await fetch(url);
            if (!response.ok) throw new Error('Network response was not ok');
            
            const data = await response.json();
            allReleases = data.releases || [];
            
            // Show cache indicator details
            if (data.source.startsWith('cache')) {
                cacheIndicator.style.display = 'flex';
                const dateStr = new Date(data.cached_at * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                cacheTime.textContent = `Cached at ${dateStr}`;
            } else {
                cacheIndicator.style.display = 'flex';
                cacheTime.textContent = 'Fetched fresh';
                setTimeout(() => { cacheIndicator.style.display = 'none'; }, 4000);
            }
            
            // Process and Parse all notes
            processReleases();
            renderFilteredFeed();
            
            if (forceRefresh) {
                showToast('Release notes updated successfully!', 'success');
            }
        } catch (error) {
            console.error('Error fetching release notes:', error);
            showToast('Failed to fetch release notes. Please try again.', 'error');
            skeletonFeed.style.display = 'none';
        } finally {
            setLoadingState(false);
        }
    }

    function setLoadingState(isLoading) {
        if (isLoading) {
            btnRefresh.classList.add('loading');
            btnRefresh.disabled = true;
            skeletonFeed.style.display = 'block';
            releasesList.style.display = 'none';
            emptyState.style.display = 'none';
        } else {
            btnRefresh.classList.remove('loading');
            btnRefresh.disabled = false;
            skeletonFeed.style.display = 'none';
            releasesList.style.display = 'block';
        }
    }

    // Parses raw HTML content into individual update blocks
    function processReleases() {
        parsedNotes = [];
        
        allReleases.forEach(release => {
            const date = release.title;
            const entryId = release.id;
            const updatedRaw = release.updated;
            
            // Parse notes from XML content field using DOMParser
            const parser = new DOMParser();
            const doc = parser.parseFromString(release.content, 'text/html');
            const children = Array.from(doc.body.children);
            
            let currentItem = null;
            
            children.forEach(child => {
                const isHeader = /^H[1-6]$/i.test(child.tagName);
                
                if (isHeader) {
                    if (currentItem) {
                        finalizeItem(currentItem, date, entryId, updatedRaw);
                    }
                    currentItem = {
                        type: child.textContent.trim(),
                        htmlParts: [],
                        links: []
                    };
                } else {
                    if (!currentItem) {
                        // Create default item if content exists before header
                        currentItem = {
                            type: 'Update',
                            htmlParts: [],
                            links: []
                        };
                    }
                    currentItem.htmlParts.push(child.outerHTML);
                    
                    // Extract links for Twitter attachments
                    const anchors = child.querySelectorAll('a');
                    anchors.forEach(a => {
                        const href = a.getAttribute('href');
                        if (href && !currentItem.links.includes(href)) {
                            currentItem.links.push(href);
                        }
                    });
                }
            });
            
            if (currentItem) {
                finalizeItem(currentItem, date, entryId, updatedRaw);
            }
        });
    }

    function finalizeItem(item, date, entryId, updatedRaw) {
        const fullHtml = item.htmlParts.join('\n');
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = fullHtml;
        const rawText = tempDiv.textContent || tempDiv.innerText || '';
        
        // Create unique ID for this specific note
        const noteId = `${entryId}_${item.type}_${hashCode(rawText.substring(0, 30))}`;
        
        parsedNotes.push({
            id: noteId,
            date: date,
            updatedRaw: updatedRaw,
            type: item.type,
            htmlContent: fullHtml,
            rawText: rawText.trim().replace(/\s+/g, ' '),
            links: item.links
        });
    }

    // Utility hash code function to create unique IDs for list elements
    function hashCode(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            hash = (hash << 5) - hash + str.charCodeAt(i);
            hash |= 0;
        }
        return Math.abs(hash).toString(36);
    }

    // Filter and Sort the Feed
    function renderFilteredFeed() {
        // Apply filters
        let filtered = parsedNotes.filter(note => {
            // 1. Type Filter
            if (currentFilterType !== 'all') {
                if (note.type.toLowerCase() !== currentFilterType) return false;
            }
            
            // 2. Search Query
            if (searchQuery) {
                const searchInText = note.rawText.toLowerCase().includes(searchQuery);
                const searchInType = note.type.toLowerCase().includes(searchQuery);
                const searchInDate = note.date.toLowerCase().includes(searchQuery);
                if (!searchInText && !searchInType && !searchInDate) return false;
            }
            
            // 3. Bookmarks Filter (if active)
            if (showBookmarksOnly) {
                if (!bookmarks.includes(note.id)) return false;
            }
            
            return true;
        });

        // Store globally for Export CSV
        currentFilteredNotes = filtered;

        // Group notes by date
        const grouped = {};
        filtered.forEach(note => {
            if (!grouped[note.date]) {
                grouped[note.date] = {
                    date: note.date,
                    updatedRaw: note.updatedRaw,
                    notes: []
                };
            }
            grouped[note.date].notes.push(note);
        });

        // Convert grouped object to array and sort dates
        let groupedArray = Object.values(grouped);
        
        groupedArray.sort((a, b) => {
            const dateA = new Date(a.updatedRaw);
            const dateB = new Date(b.updatedRaw);
            return currentSort === 'newest' ? dateB - dateA : dateA - dateB;
        });

        // Update Stats bar
        const totalNotesCount = filtered.length;
        const datesCount = groupedArray.length;
        if (totalNotesCount === 0) {
            statsText.textContent = 'No updates match filters';
            releasesList.innerHTML = '';
            emptyState.style.display = 'flex';
        } else {
            statsText.textContent = `Showing ${totalNotesCount} update${totalNotesCount > 1 ? 's' : ''} across ${datesCount} date${datesCount > 1 ? 's' : ''}`;
            emptyState.style.display = 'none';
            renderFeedDOM(groupedArray);
        }
    }

    // Render the Grouped Timeline DOM
    function renderFeedDOM(groupedArray) {
        releasesList.innerHTML = '';
        
        groupedArray.forEach(group => {
            const card = document.createElement('div');
            card.className = 'day-card';
            card.id = `card-${group.date.replace(/[^a-zA-Z0-9]/g, '_')}`;
            
            // Header for the date
            const header = document.createElement('div');
            header.className = 'day-header';
            
            const badgeCount = group.notes.length;
            header.innerHTML = `
                <div class="day-title">
                    <h2>${group.date}</h2>
                    <span class="day-badge">${badgeCount} note${badgeCount > 1 ? 's' : ''}</span>
                </div>
                <div class="day-actions" style="display: flex; align-items: center; gap: 0.6rem;">
                    <button class="btn-card-copy" title="Copy day's updates" data-date="${group.date}">
                        <i data-lucide="copy" class="size-sm"></i>
                    </button>
                    <i data-lucide="chevron-down" class="chevron-icon"></i>
                </div>
            `;
            
            // Toggle Collapsed Card
            header.addEventListener('click', () => {
                card.classList.toggle('collapsed');
            });

            // Card Copy Button
            const btnCardCopy = header.querySelector('.btn-card-copy');
            btnCardCopy.addEventListener('click', (e) => {
                e.stopPropagation(); // Stop chevron toggle event
                copyDayNotes(group.date, group.notes);
            });
            
            // Content container
            const content = document.createElement('div');
            content.className = 'day-content';
            
            // Append each individual release item
            group.notes.forEach(note => {
                const item = document.createElement('div');
                item.className = 'release-item';
                
                const isBookmarked = bookmarks.includes(note.id);
                const starIcon = isBookmarked ? 'star-filled' : 'star';
                const starClass = isBookmarked ? 'text-warning' : '';
                
                const typeClass = note.type.toLowerCase();
                
                item.innerHTML = `
                    <div class="item-meta">
                        <span class="type-badge ${typeClass}">${note.type}</span>
                        <div class="item-actions">
                            <button class="btn-share btn-star" title="Bookmark update" data-id="${note.id}">
                                <i data-lucide="star" class="icon-star ${isBookmarked ? 'star-active' : ''}"></i>
                            </button>
                            <button class="btn-share btn-twitter-share" title="Compose Tweet" data-id="${note.id}">
                                <i data-lucide="twitter"></i>
                            </button>
                        </div>
                    </div>
                    <div class="item-description">
                        ${note.htmlContent}
                    </div>
                `;
                
                // Add Bookmark trigger
                const btnStar = item.querySelector('.btn-star');
                btnStar.addEventListener('click', (e) => {
                    e.stopPropagation();
                    toggleBookmark(note.id);
                });
                
                // Add Twitter Composer trigger
                const btnTwitter = item.querySelector('.btn-twitter-share');
                btnTwitter.addEventListener('click', (e) => {
                    e.stopPropagation();
                    openTweetComposer(note);
                });
                
                content.appendChild(item);
            });
            
            card.appendChild(header);
            card.appendChild(content);
            releasesList.appendChild(card);
        });
        
        initIcons();
        
        // Custom styling for star active icons in DOM
        document.querySelectorAll('.icon-star.star-active').forEach(icon => {
            icon.style.fill = 'var(--accent-orange)';
            icon.style.color = 'var(--accent-orange)';
        });
    }

    // Toggle Expand / Collapse All Cards
    function toggleAllCollapse(collapse) {
        const cards = document.querySelectorAll('.day-card');
        cards.forEach(card => {
            if (collapse) {
                card.classList.add('collapsed');
            } else {
                card.classList.remove('collapsed');
            }
        });
    }

    // Bookmarking Logic
    function toggleBookmark(noteId) {
        const index = bookmarks.indexOf(noteId);
        if (index === -1) {
            bookmarks.push(noteId);
            showToast('Added to Bookmarks', 'info');
        } else {
            bookmarks.splice(index, 1);
            showToast('Removed from Bookmarks', 'info');
        }
        localStorage.setItem('bq_bookmarks', JSON.stringify(bookmarks));
        
        // Re-render current view (keeps scroll position but updates icon fill)
        renderFilteredFeed();
    }

    // Modal State variables
    let activeShareNote = null;

    // Open Tweet Composer Modal
    function openTweetComposer(note) {
        activeShareNote = note;
        
        // Draft default tweet text
        const maxDescLen = 160;
        let desc = note.rawText;
        if (desc.length > maxDescLen) {
            desc = desc.substring(0, maxDescLen - 3) + '...';
        }
        
        // Pre-fill textarea
        const defaultTweet = `BigQuery Update (${note.date}): [${note.type}] ${desc} #BigQuery`;
        tweetTextarea.value = defaultTweet;
        
        // Set link preview if any links exist in the note
        if (note.links && note.links.length > 0) {
            const firstLink = note.links[0];
            linkPreview.style.display = 'flex';
            linkPreviewUrl.textContent = firstLink;
            // Clicking preview card opens the link
            linkPreview.onclick = () => window.open(firstLink, '_blank');
        } else {
            linkPreview.style.display = 'none';
        }
        
        // Show modal
        tweetModal.style.display = 'flex';
        document.body.style.overflow = 'hidden'; // Lock background scroll
        
        // Focus textarea and position cursor at end
        tweetTextarea.focus();
        tweetTextarea.setSelectionRange(tweetTextarea.value.length, tweetTextarea.value.length);
        
        updateCharCount();
    }

    function closeTweetModal() {
        tweetModal.style.display = 'none';
        document.body.style.overflow = 'auto'; // Restore scroll
        activeShareNote = null;
    }

    // Update character limit counter
    function updateCharCount() {
        const text = tweetTextarea.value;
        
        // Twitter url counting rule: URLs count as exactly 23 chars.
        // We will simulate character count. We will search for http/https links in the text.
        // For simplicity, we just count the text length, but if we have an attached url, 
        // it doesn't count against the text area unless typed in.
        const charLength = text.length;
        
        // Total budget is 280 characters.
        const limit = 280;
        const remaining = limit - charLength;
        
        charCount.textContent = remaining;
        
        // Ring SVG update
        const percent = Math.min(100, (charLength / limit) * 100);
        const offset = circumference - (percent / 100) * circumference;
        charProgress.style.strokeDashoffset = offset;
        
        // Colors warning / danger triggers
        charCount.className = '';
        charProgress.style.stroke = 'var(--twitter-blue)';
        
        if (remaining <= 20 && remaining >= 0) {
            charCount.classList.add('char-warning');
            charProgress.style.stroke = 'var(--accent-orange)';
        } else if (remaining < 0) {
            charCount.classList.add('char-danger');
            charProgress.style.stroke = 'var(--tag-issue)';
        }
        
        // Disable post button if length exceeded or empty
        btnPostTweet.disabled = (charLength === 0 || remaining < 0);
    }

    // Copy Tweet Text to Clipboard
    async function copyTweetText() {
        try {
            await navigator.clipboard.writeText(tweetTextarea.value);
            showToast('Tweet copied to clipboard!', 'success');
        } catch (err) {
            showToast('Failed to copy text', 'error');
        }
    }

    // Post to Twitter Intent URL
    function postToTwitter() {
        if (btnPostTweet.disabled) return;
        
        const text = encodeURIComponent(tweetTextarea.value);
        let intentUrl = `https://twitter.com/intent/tweet?text=${text}`;
        
        // Append URL parameter if we have an attached link
        if (activeShareNote && activeShareNote.links && activeShareNote.links.length > 0) {
            const attachedUrl = encodeURIComponent(activeShareNote.links[0]);
            intentUrl += `&url=${attachedUrl}`;
        }
        
        window.open(intentUrl, '_blank', 'width=550,height=420');
        closeTweetModal();
        showToast('Redirected to Twitter/X', 'info');
    }

    // Copy an entire Day's notes to Clipboard in Markdown Format
    async function copyDayNotes(date, notes) {
        try {
            let text = `BigQuery Release Notes - ${date}\n`;
            text += "=".repeat(text.length - 1) + "\n\n";
            
            notes.forEach((note, index) => {
                text += `${index + 1}. [${note.type}] ${note.rawText}\n\n`;
            });
            
            await navigator.clipboard.writeText(text);
            showToast(`Copied notes for ${date} to clipboard!`, 'success');
        } catch (err) {
            showToast('Failed to copy to clipboard', 'error');
        }
    }

    // Export Currently Filtered Notes to CSV File
    function exportToCSV() {
        if (currentFilteredNotes.length === 0) {
            showToast('No updates to export', 'error');
            return;
        }
        
        const csvRows = [["Date", "Type", "Update Description", "Links"]];
        
        currentFilteredNotes.forEach(note => {
            csvRows.push([
                note.date,
                note.type,
                note.rawText,
                (note.links || []).join('; ')
            ]);
        });
        
        // Parse into standard double-quoted CSV values
        const csvString = csvRows.map(row => 
            row.map(val => `"${val.replace(/"/g, '""').replace(/\n/g, ' ')}"`).join(',')
        ).join('\n');
        
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `bigquery_release_notes_${new Date().toISOString().slice(0,10)}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showToast(`Exported ${currentFilteredNotes.length} updates to CSV!`, 'success');
    }

    // Toast Notification Maker
    function showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        let iconName = 'info';
        if (type === 'success') iconName = 'check-circle';
        if (type === 'error') iconName = 'alert-triangle';
        
        toast.innerHTML = `
            <i data-lucide="${iconName}" class="toast-icon ${type}"></i>
            <span class="toast-message">${message}</span>
        `;
        
        toastContainer.appendChild(toast);
        initIcons();
        
        // Remove after 3 seconds
        setTimeout(() => {
            toast.classList.add('removing');
            toast.addEventListener('transitionend', () => {
                toast.remove();
            });
        }, 3000);
    }
});

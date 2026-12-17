// ===== State =====
let data = JSON.parse(JSON.stringify(defaultData));
let editingLinkId = null;
let currentEngine = 'google';

// ===== Init =====
async function init() {
  await loadBookmarkData();
  loadData();
  currentEngine = data.settings.defaultEngine;
  applyTheme(data.settings.theme, false);
  updateTime();
  setInterval(updateTime, 1000);
  typeGreeting();
  renderQuickActions();
  renderBookmarks();
  renderNotes();
  renderTodos();
  renderFriendLinks();
  renderFooterLegal();
  renderFooterLegal1();
  setupSearch();
  setupKeyboard();
  initSettingsUI();
  updateAnnouncement();
  renderCategoryDropdown();
  setupCategoryDropdown();
  setupStickyHeader();
  // 页面加载完成后滚动到顶部
  window.scrollTo(0, 0);
}

// ===== LocalStorage =====
function loadData() {
  try {
    const saved = localStorage.getItem('startPageData_v2');
    if (saved) {
      const parsed = JSON.parse(saved);
      data.categories = parsed.categories || data.categories;
      data.links = parsed.links || data.links;
      data.notes = parsed.notes || data.notes;
      data.todos = parsed.todos || data.todos;
      data.settings = { ...data.settings, ...(parsed.settings || {}) };
    }
    // 如果本地没有分类/链接数据，使用 bookmarks.json 的
    if (data.categories.length === 0 && bookmarkData.categories.length > 0) {
      data.categories = JSON.parse(JSON.stringify(bookmarkData.categories));
      data.links = JSON.parse(JSON.stringify(bookmarkData.links));
    }
  } catch (e) { console.error('加载数据失败', e); }
}

function saveData() {
  try { localStorage.setItem('startPageData_v2', JSON.stringify(data)); }
  catch (e) { console.error('保存数据失败', e); }
}

// ===== Theme =====
function applyTheme(themeId, animate) {
  const html = document.documentElement;
  if (animate !== false) {
    html.classList.add('theme-transitioning');
    clearTimeout(html._themeTimer);
    html._themeTimer = setTimeout(() => html.classList.remove('theme-transitioning'), 400);
  }
  if (themeId === 'light') {
    html.removeAttribute('data-theme');
  } else {
    html.setAttribute('data-theme', themeId);
  }
  data.settings.theme = themeId;
  updateThemeOptions();
}

function cycleTheme() {
  const ids = themes.map(t => t.id);
  const idx = ids.indexOf(data.settings.theme);
  const next = ids[(idx + 1) % ids.length];
  applyTheme(next);
  saveData();
  showToast(`已切换到「${themes.find(t => t.id === next).name}」主题`, 'success');
}

function setTheme(themeId) {
  applyTheme(themeId);
  saveData();
}

function updateThemeOptions() {
  const container = document.getElementById('themeOptions');
  if (!container) return;
  container.innerHTML = themes.map(t => `
    <div class="theme-option ${data.settings.theme === t.id ? 'active' : ''}" onclick="setTheme('${t.id}')">
      <div class="theme-dot" style="background:linear-gradient(135deg,${t.colors[0]},${t.colors[1]})"></div>
      ${t.name}
    </div>
  `).join('');
}

function toggleAutoTheme() {
  data.settings.autoTheme = document.getElementById('autoTheme').checked;
  if (data.settings.autoTheme) checkAutoTheme();
  saveData();
}

function checkAutoTheme() {
  if (!data.settings.autoTheme) return;
  const hour = new Date().getHours();
  const isDark = hour < 6 || hour >= 18;
  const target = isDark ? 'mono' : 'light';
  if (data.settings.theme !== target) {
    applyTheme(target);
    saveData();
  }
}

// ===== Time & Date =====
function updateTime() {
  const now = new Date();
  const use24 = data.settings.use24Hour;
  const showSec = data.settings.showSeconds;

  let hours = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');

  if (!use24) hours = hours % 12 || 12;
  hours = String(hours).padStart(2, '0');

  let timeStr = `${hours}:${minutes}`;
  if (showSec) timeStr += `:${seconds}`;

  document.getElementById('timeDisplay').textContent = timeStr;

  const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const months = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
  const dateStr = `${now.getFullYear()}年${months[now.getMonth()]}${now.getDate()}日 ${days[now.getDay()]}`;
  document.getElementById('dateDisplay').textContent = dateStr;
}

// ===== Typing Greeting =====
function typeGreeting() {
  const el = document.getElementById('greeting');
  const text = greetings[Math.floor(Math.random() * greetings.length)];
  let i = 0;
  el.innerHTML = '<span class="cursor"></span>';

  const type = () => {
    if (i <= text.length) {
      el.innerHTML = text.slice(0, i) + '<span class="cursor"></span>';
      i++;
      setTimeout(type, 70 + Math.random() * 50);
    }
  };
  setTimeout(type, 500);
}

// ===== Announcement =====
let announcementTimer = null;
let currentAnnouncementIndex = 0;

function updateAnnouncement() {
  const bar = document.getElementById('announcementBar');
  const text = document.getElementById('announcementText');
  const announcements = bookmarkData.announcements || [];

  if (announcements.length === 0) {
    bar.classList.add('hidden');
    return;
  }

  bar.classList.remove('hidden');
  currentAnnouncementIndex = 0;
  text.textContent = announcements[0];

  // 只有多条公告时才启动循环
  if (announcementTimer) clearInterval(announcementTimer);
  if (announcements.length > 1) {
    announcementTimer = setInterval(() => {
      currentAnnouncementIndex = (currentAnnouncementIndex + 1) % announcements.length;
      text.classList.add('announcement-fade-out');
      setTimeout(() => {
        text.textContent = announcements[currentAnnouncementIndex];
        text.classList.remove('announcement-fade-out');
      }, 300);
    }, 5000);
  }
}

function closeAnnouncement() {
  document.getElementById('announcementBar').classList.add('hidden');
  if (announcementTimer) clearInterval(announcementTimer);
}

// ===== Quick Actions =====
function renderQuickActions() {
  const container = document.getElementById('quickActions');
  const actions = (bookmarkData.quickActions && bookmarkData.quickActions.length > 0)
    ? bookmarkData.quickActions
    : [];
  container.innerHTML = actions.map(a => `
    <a class="quick-action" href="${a.url}" target="_blank" rel="noopener">
      <span>${a.icon}</span>
      <span>${a.name}</span>
    </a>
  `).join('');
}

// ===== Bookmarks =====
function renderBookmarks() {
  const container = document.getElementById('bookmarkSections');
  container.innerHTML = '';

  data.categories.forEach((cat, idx) => {
    const links = data.links.filter(l => l.category === cat.id);
    if (links.length === 0 && cat.id !== 'frequent') return;

    const section = document.createElement('div');
    section.className = 'fade-in';
    section.id = 'cat-' + cat.id;
    section.style.animationDelay = `${0.2 + idx * 0.04}s`;

    const title = document.createElement('div');
    title.className = 'section-title';
    title.innerHTML = `<span>${cat.icon} ${cat.name}</span><span class="title-line"></span>`;

    const grid = document.createElement('div');
    grid.className = 'nav-grid';

    links.forEach(link => {
      grid.appendChild(createLinkCard(link));
    });

    const addBtn = document.createElement('div');
    addBtn.className = 'nav-card add-card';
    addBtn.onclick = () => openAddModal(cat.id);
    addBtn.innerHTML = `<span class="add-icon">+</span>`;
    grid.appendChild(addBtn);

    section.appendChild(title);
    section.appendChild(grid);
    container.appendChild(section);
  });
}

function createLinkCard(link) {
  const a = document.createElement('a');
  a.className = 'nav-card';
  a.href = link.url;
  a.target = '_blank';
  a.rel = 'noopener';
  a.innerHTML = `
    <div class="card-icon">${link.icon || '◈'}</div>
    <div class="card-info">
      <div class="card-title">${escapeHtml(link.name)}</div>
      <div class="card-desc">${escapeHtml(link.desc || '')}</div>
    </div>
    <div class="card-actions">
      <button onclick="event.preventDefault(); editLink(${link.id})" title="编辑">✎</button>
      <button class="delete" onclick="event.preventDefault(); deleteLink(${link.id})" title="删除">✕</button>
    </div>
  `;
  return a;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ===== Friend Links =====
function renderFriendLinks() {
  const section = document.getElementById('friendLinksSection');
  const grid = document.getElementById('friendLinksGrid');
  const links = (bookmarkData.friendLinks && bookmarkData.friendLinks.length > 0)
    ? bookmarkData.friendLinks
    : [];

  if (links.length === 0) {
    section.style.display = 'none';
    return;
  }
  section.style.display = '';

  grid.innerHTML = links.map(link => `
    <a class="friend-link-item" href="${escapeHtml(link.url)}" target="_blank" rel="noopener" title="${escapeHtml(link.desc || '')}">
      <span class="fl-dot"></span>
      <span>${escapeHtml(link.name)}</span>
      ${link.desc ? `<span class="fl-sep">— ${escapeHtml(link.desc)}</span>` : ''}
    </a>
  `).join('');
}

// ===== Footer Legal =====
function renderFooterLegal() {
  const container = document.getElementById('footerLegal');
  const siteInfo = bookmarkData.siteInfo || {};
  const icp = siteInfo.icp || '';
  const copyright = siteInfo.copyright || '';

  let html = '';
  if (icp) {
    html += `<a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener" class="footer-icp">${escapeHtml(icp)}</a>`;
  }
  if (copyright) {
    html += `<span class="footer-copyright">${escapeHtml(copyright)}</span>`;
  }

  container.innerHTML = html;
}
// ===== Footer Legal1自定义第三行内容 =====
function renderFooterLegal1() {
  const container = document.getElementById('footerLegal1');
  const FootTest3 = bookmarkData.FootTest3 || {};
  const Test1 = FootTest3.Test1 || '';
  const Test2 = FootTest3.Test2 || '';

  let html = '';
  if (Test1) {
    html += `<a href="https://www.loadany.com/" target="_blank" rel="noopener" class="footer-icp">${escapeHtml(Test1)}</a>`;
  }
  if (Test2) {
    html += `<span class="footer-copyright">${escapeHtml(Test2)}</span>`;
  }

  container.innerHTML = html;
}
// ===== Notes =====
function renderNotes() {
  const grid = document.getElementById('notesGrid');
  grid.innerHTML = '';

  data.notes.forEach(note => {
    const card = document.createElement('div');
    card.className = 'note-card';
    card.innerHTML = `
      <div class="note-header">
        <div class="note-color" style="background:${note.color}"></div>
        <div class="note-actions">
          <button onclick="changeNoteColor(${note.id})" title="换色">●</button>
          <button onclick="deleteNote(${note.id})" title="删除">✕</button>
        </div>
      </div>
      <textarea placeholder="写点什么..." onblur="saveNote(${note.id}, this.value)">${escapeHtml(note.content)}</textarea>
    `;
    grid.appendChild(card);
  });

  const addBtn = document.createElement('div');
  addBtn.className = 'note-card add-note';
  addBtn.onclick = addNote;
  addBtn.innerHTML = '<span>+ 新建便签</span>';
  grid.appendChild(addBtn);
}

function addNote() {
  const newId = Math.max(...data.notes.map(n => n.id), 0) + 1;
  const color = noteColors[Math.floor(Math.random() * noteColors.length)];
  data.notes.push({ id: newId, content: '', color });
  saveData();
  renderNotes();
  showToast('便签已创建', 'success');
}

function saveNote(id, content) {
  const note = data.notes.find(n => n.id === id);
  if (note) { note.content = content; saveData(); }
}

function changeNoteColor(id) {
  const note = data.notes.find(n => n.id === id);
  if (note) {
    const idx = noteColors.indexOf(note.color);
    note.color = noteColors[(idx + 1) % noteColors.length];
    saveData();
    renderNotes();
  }
}

function deleteNote(id) {
  data.notes = data.notes.filter(n => n.id !== id);
  saveData();
  renderNotes();
  showToast('便签已删除', 'success');
}

// ===== Todos =====
function renderTodos() {
  const list = document.getElementById('todoList');
  const count = document.getElementById('todoCount');
  const active = data.todos.filter(t => !t.completed).length;
  count.textContent = active > 0 ? `${active} 待完成` : '';

  list.innerHTML = '';
  data.todos.forEach(todo => {
    const item = document.createElement('div');
    item.className = `todo-item ${todo.completed ? 'completed' : ''}`;
    item.innerHTML = `
      <div class="todo-checkbox" onclick="toggleTodo(${todo.id})">${todo.completed ? '✓' : ''}</div>
      <div class="todo-text" onclick="toggleTodo(${todo.id})">${escapeHtml(todo.text)}</div>
      <button class="todo-delete" onclick="deleteTodo(${todo.id})" title="删除">✕</button>
    `;
    list.appendChild(item);
  });
}

function handleTodoKey(e) {
  if (e.key === 'Enter') {
    const input = document.getElementById('todoInput');
    const text = input.value.trim();
    if (!text) return;
    const newId = Math.max(...data.todos.map(t => t.id), 0) + 1;
    data.todos.push({ id: newId, text, completed: false });
    saveData();
    renderTodos();
    input.value = '';
    showToast('待办已添加', 'success');
  }
}

function toggleTodo(id) {
  const todo = data.todos.find(t => t.id === id);
  if (todo) {
    todo.completed = !todo.completed;
    saveData();
    renderTodos();
  }
}

function deleteTodo(id) {
  data.todos = data.todos.filter(t => t.id !== id);
  saveData();
  renderTodos();
}

// ===== Search =====
function setupSearch() {
  const input = document.getElementById('searchInput');
  const dropdown = document.getElementById('searchDropdown');

  input.addEventListener('input', (e) => {
    const query = e.target.value.trim();
    if (!query) { dropdown.classList.remove('active'); return; }

    const results = data.links.filter(l =>
      l.name.toLowerCase().includes(query.toLowerCase()) ||
      (l.desc && l.desc.toLowerCase().includes(query.toLowerCase())) ||
      l.url.toLowerCase().includes(query.toLowerCase())
    );

    if (results.length === 0) {
      dropdown.innerHTML = '<div class="no-results">未找到匹配结果</div>';
    } else {
      dropdown.innerHTML = results.map(l => {
        const cat = data.categories.find(c => c.id === l.category);
        return `
          <div class="dropdown-item" onclick="window.open('${l.url}', '_blank')">
            <div class="item-icon">${l.icon || '◈'}</div>
            <div class="item-info">
              <div class="item-title">${highlightMatch(l.name, query)}</div>
              <div class="item-url">${highlightMatch(l.url, query)}</div>
            </div>
            <span class="item-tag">${cat ? cat.name : '其他'}</span>
          </div>
        `;
      }).join('');
    }
    dropdown.classList.add('active');
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const query = input.value.trim();
      if (query) {
        if (query.startsWith('http')) {
          window.open(query, '_blank');
        } else {
          const engine = data.settings.engines[currentEngine];
          window.open(engine.url + encodeURIComponent(query), '_blank');
        }
      }
    }
    if (e.key === 'Escape') { dropdown.classList.remove('active'); input.blur(); }
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-container')) dropdown.classList.remove('active');
  });
}

function highlightMatch(text, query) {
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return escapeHtml(text);
  return escapeHtml(text.slice(0, idx)) +
    `<mark style="background:var(--accent);color:#fff;padding:0 2px;border-radius:2px;font-size:0.85em;">${escapeHtml(text.slice(idx, idx + query.length))}</mark>` +
    escapeHtml(text.slice(idx + query.length));
}

function changeSearchEngine(engine) {
  currentEngine = engine;
  data.settings.defaultEngine = engine;
  saveData();
}

// ===== Keyboard Shortcuts =====
function setupKeyboard() {
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    if (e.key === '/') {
      e.preventDefault();
      document.getElementById('searchInput').focus();
    }
    if (e.key === 't' || e.key === 'T') {
      cycleTheme();
    }
    if (e.key === 'n' || e.key === 'N') {
      addNote();
    }
  });
}

// ===== Modal =====
function openModal(id) {
  const el = document.getElementById(id);
  el.classList.add('active');
}
function closeModal(id) {
  document.getElementById(id).classList.remove('active');
}

function openAddModal(catId) {
  editingLinkId = null;
  document.getElementById('linkModalTitle').textContent = '添加导航';
  document.getElementById('linkName').value = '';
  document.getElementById('linkUrl').value = '';
  document.getElementById('linkIcon').value = '';
  document.getElementById('linkDesc').value = '';
  populateCategorySelect(catId);
  openModal('linkModal');
}

function editLink(id) {
  const link = data.links.find(l => l.id === id);
  if (!link) return;
  editingLinkId = id;
  document.getElementById('linkModalTitle').textContent = '编辑导航';
  document.getElementById('linkName').value = link.name;
  document.getElementById('linkUrl').value = link.url;
  document.getElementById('linkIcon').value = link.icon || '';
  document.getElementById('linkDesc').value = link.desc || '';
  populateCategorySelect(link.category);
  openModal('linkModal');
}

function populateCategorySelect(selectedId) {
  const select = document.getElementById('linkCategory');
  select.innerHTML = data.categories.map(c =>
    `<option value="${c.id}" ${c.id === selectedId ? 'selected' : ''}>${c.icon} ${c.name}</option>`
  ).join('');
}

function saveLink() {
  const name = document.getElementById('linkName').value.trim();
  const url = document.getElementById('linkUrl').value.trim();
  const category = document.getElementById('linkCategory').value;
  const icon = document.getElementById('linkIcon').value.trim();
  const desc = document.getElementById('linkDesc').value.trim();

  if (!name || !url) { showToast('请填写名称和网址', 'error'); return; }
  if (!url.startsWith('http')) { showToast('网址需以 http:// 开头', 'error'); return; }

  if (editingLinkId) {
    const link = data.links.find(l => l.id === editingLinkId);
    if (link) { Object.assign(link, { name, url, category, icon, desc }); showToast('已更新', 'success'); }
  } else {
    const newId = Math.max(...data.links.map(l => l.id), 0) + 1;
    data.links.push({ id: newId, name, url, category, icon, desc });
    showToast('已添加', 'success');
  }

  saveData();
  closeModal('linkModal');
  renderBookmarks();
}

function deleteLink(id) {
  if (!confirm('确定删除？')) return;
  data.links = data.links.filter(l => l.id !== id);
  saveData();
  renderBookmarks();
  showToast('已删除', 'success');
}

// ===== Category Dropdown =====
function renderCategoryDropdown() {
  const dropdown = document.getElementById('categoryDropdown');
  const cats = data.categories.filter(cat => {
    const links = data.links.filter(l => l.category === cat.id);
    return links.length > 0 || cat.id === 'frequent';
  });
  dropdown.innerHTML = cats.map(cat => `
    <div class="category-dropdown-item" onclick="scrollToCategory('${cat.id}')">
      <span>${cat.icon}</span>
      <span>${cat.name}</span>
    </div>
  `).join('');
}

function setupCategoryDropdown() {
  const dropdown = document.getElementById('categoryDropdown');
  document.addEventListener('click', function(e) {
    const wrap = document.querySelector('.category-dropdown-wrap');
    if (wrap && !wrap.contains(e.target)) {
      dropdown.classList.remove('open');
    }
  });
}

function toggleCategoryDropdown() {
  document.getElementById('categoryDropdown').classList.toggle('open');
}

function scrollToCategory(catId) {
  const el = document.getElementById('cat-' + catId);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  document.getElementById('categoryDropdown').classList.remove('open');
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function setupStickyHeader() {
  const topBar = document.querySelector('.top-bar');
  if (!topBar) return;
  window.addEventListener('scroll', function() {
    if (window.scrollY > 10) {
      topBar.classList.add('is-stuck');
    } else {
      topBar.classList.remove('is-stuck');
    }
  }, { passive: true });
}

// ===== Settings =====
function initSettingsUI() {
  document.getElementById('showSeconds').checked = data.settings.showSeconds;
  document.getElementById('use24Hour').checked = data.settings.use24Hour;
  document.getElementById('autoTheme').checked = data.settings.autoTheme;

  const engineSelect = document.getElementById('defaultEngine');
  engineSelect.innerHTML = Object.entries(data.settings.engines).map(([k, v]) =>
    `<option value="${k}" ${k === data.settings.defaultEngine ? 'selected' : ''}>${v.name}</option>`
  ).join('');

  document.getElementById('searchEngine').value = data.settings.defaultEngine;
  updateThemeOptions();
}

function openSettingsModal() {
  initSettingsUI();
  openModal('settingsModal');
}

function toggleSetting(key) {
  data.settings[key] = document.getElementById(key).checked;
  saveData();
  if (key === 'showSeconds' || key === 'use24Hour') updateTime();
}

function changeDefaultEngine(engine) {
  data.settings.defaultEngine = engine;
  currentEngine = engine;
  document.getElementById('searchEngine').value = engine;
  saveData();
}

function saveSettings() {
  saveData();
  closeModal('settingsModal');
  showToast('设置已保存', 'success');
}

function exportData() {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `start-backup-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('数据已导出', 'success');
}

function importData(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const imported = JSON.parse(e.target.result);
      if (imported.links && imported.categories) {
        data = imported;
        saveData();
        location.reload();
      } else {
        showToast('无效的数据文件', 'error');
      }
    } catch { showToast('导入失败', 'error'); }
  };
  reader.readAsText(file);
  input.value = '';
}

function resetData() {
  if (confirm('确定恢复默认？所有自定义数据将丢失。')) {
    localStorage.removeItem('startPageData_v2');
    location.reload();
  }
}

// ===== Toast =====
function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${type === 'success' ? '◈' : '◈'}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// ===== LoadAny =====
init();
setInterval(checkAutoTheme, 60000);

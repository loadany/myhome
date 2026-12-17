// ===== Default Data =====
// 导航链接、分类、快捷操作等数据已从 data/bookmarks.json 分离
// 如需修改导航内容，请直接编辑该 JSON 文件

const defaultData = {
  categories: [],
  links: [],
  notes: [
    { id: 1, content: '点击编辑便签内容...', color: '#a78bfa' }
  ],
  todos: [
    { id: 1, text: '欢迎使用 LoadAny 导航！', completed: false }
  ],
  settings: {
    theme: 'light',
    autoTheme: false,
    showSeconds: true,
    use24Hour: true,
    defaultEngine: 'baidu',
    engines: {
      google: { name: 'Google', url: 'https://www.google.com/search?q=' },
      bing: { name: 'Bing', url: 'https://www.bing.com/search?q=' },
      duckduckgo: { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
      baidu: { name: '百度', url: 'https://www.baidu.com/s?wd=' }
    }
  }
};

const greetings = [
  '新的一天，从专注开始',
  '保持好奇，持续探索',
  '代码如诗，设计如画',
  '今天也要加油呀',
  '灵感往往来自不经意之间',
  '慢慢来，比较快',
  '每一个像素都值得被认真对待',
  '专注当下，未来可期',
  '行胜于言，质胜于量'
];

const themes = [
  { id: 'light', name: '明亮', colors: ['#6366f1', '#3b82f6', '#ec4899'] },
  { id: 'mono', name: '单色', colors: ['#d4d4d4', '#a3a3a3', '#c4c4c4'] }
];

const noteColors = ['#a78bfa', '#f472b6', '#60a5fa', '#34d399', '#fbbf24', '#fb7185'];

// 从外部 JSON 加载书签数据
let bookmarkData = { categories: [], links: [], quickActions: [], announcements: [] };

async function loadBookmarkData() {
  try {
    const response = await fetch('data/bookmarks.json');
    if (response.ok) {
      bookmarkData = await response.json();
    }
  } catch (e) {
    console.error('加载 bookmarks.json 失败', e);
  }
}

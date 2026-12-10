// Also escapes quotes, because typed text ends up inside attributes
function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str == null ? '' : String(str);
  return div.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function categoryLabel(mode, value) {
  const cat = (CATEGORIES[mode] || []).find(c => c.value === value);
  return cat ? cat.label : value;
}

// Presets plus any custom categories already used in this mode
function knownCategories(mode) {
  return [...new Set([
    ...CATEGORIES[mode].map(c => c.value),
    ...TaskStore.all(mode).map(t => t.category).filter(Boolean),
  ])];
}

// "exam", "Exam " and "EXAM" all become the same category
function normalizeCategory(mode, input) {
  const text = input.trim().replace(/\s+/g, ' ');
  const key = text.toLowerCase();
  return knownCategories(mode).find(v =>
    v.toLowerCase() === key || categoryLabel(mode, v).toLowerCase() === key
  ) || text;
}

// Presets keep their colour; custom ones always get the same colour per name
function categoryColor(value) {
  if (Object.hasOwn(CATEGORY_COLORS, value)) return CATEGORY_COLORS[value];
  const palette = ['#2558D8', '#9333EA', '#DC2626', '#0891B2', '#16A34A', '#D97706', '#DB2777', '#65A30D'];
  let hash = 0;
  for (const ch of String(value).toLowerCase()) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  return palette[hash % palette.length];
}

function categoryTagHTML(mode, value) {
  const color = categoryColor(value);
  return `<span class="category-tag" style="background:${color}22;color:${color};border-color:${color}55;">
    ${escapeHTML(categoryLabel(mode, value))}
  </span>`;
}

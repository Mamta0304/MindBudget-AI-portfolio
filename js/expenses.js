// ========================================
// EXPENSES PAGE - Full CRUD
// ========================================

let editingId = null;
let voiceRecognition = null;

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('expDate').valueAsDate = new Date();
  renderExpenses();
  setupVoice();
});

window.addEventListener('dataSync', renderExpenses);
window.addEventListener('settingsUpdated', renderExpenses);

function renderExpenses() {
  const search = document.getElementById('searchInput').value.toLowerCase();
  const period = document.getElementById('filterPeriod').value;
  const category = document.getElementById('filterCategory').value;
  const mood = document.getElementById('filterMood').value;

  let expenses = period === 'all' ? getExpenses() : getExpensesByPeriod(period);

  if (search) expenses = expenses.filter(e => e.title.toLowerCase().includes(search) || (e.notes || '').toLowerCase().includes(search) || (e.category || '').toLowerCase().includes(search));
  if (category) expenses = expenses.filter(e => e.category === category);
  if (mood) expenses = expenses.filter(e => e.mood === mood);

  const el = document.getElementById('expenseList');
  if (expenses.length === 0) {
    el.innerHTML = '<div class="empty-state"><p>📊</p><p>No expenses found</p></div>';
    return;
  }

  el.innerHTML = expenses.map(e => `
    <div class="expense-card">
      <div class="exp-icon">${getCatEmoji(e.category)}</div>
      <div class="exp-info">
        <h4>${escHtml(e.title)}</h4>
        <p>${escHtml(e.category)} • ${escHtml(e.mood)} • ${new Date(e.date || e.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
        ${e.notes ? `<p class="exp-notes">"${escHtml(e.notes)}"</p>` : ''}
      </div>
      <div class="exp-right">
        <span class="exp-amount">${formatCurrency(e.amount)}</span>
        <div class="exp-actions">
          <button onclick="editExp('${escHtml(e.id)}')" title="Edit"><i class="fas fa-edit"></i></button>
          <button onclick="deleteExp('${escHtml(e.id)}')" title="Delete"><i class="fas fa-trash"></i></button>
        </div>
      </div>
    </div>
  `).join('');
}

function openModal() {
  editingId = null;
  document.getElementById('modalTitle').textContent = 'Add Expense';
  document.getElementById('expTitle').value = '';
  document.getElementById('expAmount').value = '';
  document.getElementById('expCategory').value = '';
  document.getElementById('expMood').value = '';
  document.getElementById('expDate').valueAsDate = new Date();
  document.getElementById('expNotes').value = '';
  document.getElementById('expenseModal').classList.add('active');
  
  // Smart category detection on title input
  const titleInput = document.getElementById('expTitle');
  titleInput.removeEventListener('input', autoCategoryDetect);
  titleInput.addEventListener('input', autoCategoryDetect);
}

function autoCategoryDetect(e) {
  if (typeof CategoryDetector === 'undefined') return;
  const detected = CategoryDetector.detect(e.target.value);
  if (detected && !document.getElementById('expCategory').value) {
    document.getElementById('expCategory').value = detected;
  }
}

function closeModal() {
  document.getElementById('expenseModal').classList.remove('active');
  editingId = null;
}

async function saveExpense() {
  const title = document.getElementById('expTitle').value.trim();
  const amount = parseFloat(document.getElementById('expAmount').value);
  const category = document.getElementById('expCategory').value;
  const mood = document.getElementById('expMood').value;
  const date = document.getElementById('expDate').value;
  const notes = document.getElementById('expNotes').value.trim();

  if (!title || !amount || !category || !mood) {
    showToast('Please fill all required fields', 'error');
    return;
  }

  if (!isFinite(amount) || amount <= 0) {
    showToast('Amount must be a positive number', 'error');
    return;
  }

  if (amount > 10000000) {
    showToast('Amount seems too large. Please double-check', 'error');
    return;
  }

  if (editingId) {
    await updateExpense(editingId, { title, amount, category, mood, date, notes });
    showToast('Expense updated!', 'success');
  } else {
    const expData = { title, amount, category, mood, date, notes };
    await addExpense(expData);
    // Gen-Z personality reaction - show as big popup
    const reaction = typeof getExpenseReaction === 'function' ? getExpenseReaction(expData) : `Added: ₹${amount}`;
    showExpenseReaction(reaction, amount, category);
    if (typeof SoundFX !== 'undefined') SoundFX.play('success');
  }

  closeModal();
  renderExpenses();
}

// Big animated Gen-Z reaction popup
function showExpenseReaction(message, amount, category) {
  const emoji = {Food:'🍕',Shopping:'🛍️',Travel:'✈️',Education:'📚',Entertainment:'🎬',Bills:'📄',Health:'❤️'}[category] || '💰';
  
  // Remove existing popup
  const existing = document.getElementById('reactionPopup');
  if (existing) existing.remove();

  const popup = document.createElement('div');
  popup.id = 'reactionPopup';
  popup.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.6);backdrop-filter:blur(8px);animation:popIn .3s ease';
  popup.innerHTML = `
    <div style="text-align:center;background:rgba(26,26,36,0.95);border:1px solid rgba(139,92,246,0.3);border-radius:24px;padding:2.5rem 2rem;max-width:360px;width:90%;box-shadow:0 20px 60px rgba(139,92,246,0.3);animation:bounceIn .4s ease;">
      <div style="font-size:3.5rem;margin-bottom:1rem;">${emoji}</div>
      <div style="font-size:1.5rem;font-weight:800;color:#f1f5f9;margin-bottom:0.5rem;">${formatCurrency(amount)}</div>
      <div style="font-size:1.1rem;color:#e2e8f0;font-weight:600;line-height:1.5;margin-bottom:1rem;">${message}</div>
      <div style="font-size:0.8rem;color:#64748b;">Tap anywhere to close</div>
    </div>
  `;
  
  // Add animation styles
  if (!document.getElementById('reactionStyles')) {
    const style = document.createElement('style');
    style.id = 'reactionStyles';
    style.textContent = '@keyframes popIn{from{opacity:0}to{opacity:1}} @keyframes bounceIn{0%{transform:scale(0.5);opacity:0}50%{transform:scale(1.05)}100%{transform:scale(1);opacity:1}}';
    document.head.appendChild(style);
  }

  popup.addEventListener('click', () => popup.remove());
  document.body.appendChild(popup);
  
  // Auto-remove after 3 seconds
  setTimeout(() => { if (popup.parentNode) popup.remove(); }, 3000);
}

function editExp(id) {
  const exp = getExpenses().find(e => e.id === id);
  if (!exp) return;
  editingId = id;
  document.getElementById('modalTitle').textContent = 'Edit Expense';
  document.getElementById('expTitle').value = exp.title;
  document.getElementById('expAmount').value = exp.amount;
  document.getElementById('expCategory').value = exp.category;
  document.getElementById('expMood').value = exp.mood;
  document.getElementById('expDate').value = (exp.date || exp.createdAt).split('T')[0];
  document.getElementById('expNotes').value = exp.notes || '';
  document.getElementById('expenseModal').classList.add('active');
}

async function deleteExp(id) {
  if (!confirm('Delete this expense?')) return;
  await deleteExpense(id);
  showToast('Expense deleted', 'success');
  renderExpenses();
}

function getCatEmoji(cat) {
  return { Food: '🍕', Shopping: '🛍️', Travel: '✈️', Education: '📚', Entertainment: '🎬', Bills: '📄', Health: '❤️' }[cat] || '💰';
}

// Voice Input
function setupVoice() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return;
  voiceRecognition = new SR();
  voiceRecognition.continuous = false;
  voiceRecognition.onresult = (e) => {
    const text = e.results[0][0].transcript.toLowerCase();
    document.getElementById('voiceStatus').textContent = `"${text}"`;
    parseVoice(text);
  };
  voiceRecognition.onerror = () => { document.getElementById('voiceStatus').textContent = 'Error. Try again.'; };
}

function startVoice() {
  if (voiceRecognition) {
    document.getElementById('voiceStatus').textContent = '🎤 Listening...';
    voiceRecognition.start();
  } else {
    showToast('Voice not supported in this browser', 'error');
  }
}

function parseVoice(text) {
  // Extract the first number found as the amount
  const amountMatch = text.match(/(\d+)/);
  if (amountMatch) document.getElementById('expAmount').value = amountMatch[0];

  // Detect category
  const cats = ['food', 'shopping', 'travel', 'education', 'entertainment', 'bills', 'health'];
  for (const c of cats) {
    if (text.includes(c)) {
      document.getElementById('expCategory').value = c.charAt(0).toUpperCase() + c.slice(1);
      break;
    }
  }

  // Clean title: remove the number and common filler words, capitalise first letter
  let title = text
    .replace(/\d+\s*(rupees?|rs\.?|inr)?/gi, '')  // remove amounts like "50 rupees"
    .replace(/\b(rupees?|rs\.?|inr|spent|paid|on|for|the|a|an)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Capitalise first letter
  if (title) title = title.charAt(0).toUpperCase() + title.slice(1);

  // Fallback to full text if cleaning left nothing
  document.getElementById('expTitle').value = title || text;
}

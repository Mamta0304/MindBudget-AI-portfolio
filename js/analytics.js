// ========================================
// ANALYTICS PAGE - Charts & Insights
// ========================================

const chartColors = ['#8b5cf6','#3b82f6','#ec4899','#10b981','#f59e0b','#ef4444','#06b6d4'];
let categoryChart, moodChart, weeklyChart, monthlyChart;

document.addEventListener('DOMContentLoaded', () => {
  renderAllCharts();
  renderInsights();
});

// Listen for real-time data sync
window.addEventListener('dataSync', () => {
  renderAllCharts();
  renderInsights();
});

window.addEventListener('expenseAdded', () => {
  renderAllCharts();
  renderInsights();
});

function renderAllCharts() {
  try { renderCategoryBarChart(); } catch(e) { console.warn('Category bar chart error:', e); }
  try { renderMoodPieChart(); } catch(e) { console.warn('Mood pie chart error:', e); }
  try { renderWeeklyLineChart(); } catch(e) { console.warn('Weekly line chart error:', e); }
  try { renderMonthlyBarChart(); } catch(e) { console.warn('Monthly bar chart error:', e); }
}

function getChartOptions(title) {
  return {
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: {
        labels: {
          color: '#94a3b8',
          font: { family: 'Poppins', size: 11 }
        }
      },
      title: {
        display: false
      }
    },
    scales: {
      x: {
        ticks: { color: '#94a3b8', font: { family: 'Poppins', size: 10 } },
        grid: { color: 'rgba(255,255,255,0.05)' }
      },
      y: {
        ticks: { color: '#94a3b8', font: { family: 'Poppins', size: 10 } },
        grid: { color: 'rgba(255,255,255,0.05)' }
      }
    }
  };
}

function renderCategoryBarChart() {
  const ctx = document.getElementById('categoryBarChart');
  if (!ctx) return;

  const data = getCategoryTotals();
  const labels = Object.keys(data);
  const values = Object.values(data);

  if (categoryChart) categoryChart.destroy();

  categoryChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels.length ? labels : ['No Data'],
      datasets: [{
        label: 'Spending by Category',
        data: values.length ? values : [0],
        backgroundColor: chartColors.slice(0, labels.length || 1),
        borderRadius: 8,
        borderSkipped: false
      }]
    },
    options: getChartOptions()
  });
}

function renderMoodPieChart() {
  const ctx = document.getElementById('moodPieChart');
  if (!ctx) return;

  const data = getMoodTotals();
  const labels = Object.keys(data);
  const values = Object.values(data);

  if (moodChart) moodChart.destroy();

  moodChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels.length ? labels : ['No Data'],
      datasets: [{
        data: values.length ? values : [1],
        backgroundColor: chartColors.slice(0, labels.length || 1),
        borderWidth: 0,
        spacing: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: '#94a3b8',
            font: { family: 'Poppins', size: 11 },
            padding: 15
          }
        }
      }
    }
  });
}

function renderWeeklyLineChart() {
  const ctx = document.getElementById('weeklyLineChart');
  if (!ctx) return;

  const data = getWeeklyData();
  const labels = Object.keys(data);
  const values = Object.values(data);

  if (weeklyChart) weeklyChart.destroy();

  weeklyChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Daily Spending',
        data: values,
        borderColor: '#8b5cf6',
        backgroundColor: 'rgba(139,92,246,0.1)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#8b5cf6',
        pointBorderColor: '#8b5cf6',
        pointRadius: 4
      }]
    },
    options: getChartOptions()
  });
}

function renderMonthlyBarChart() {
  const ctx = document.getElementById('monthlyBarChart');
  if (!ctx) return;

  const data = getMonthlyData();
  const labels = Object.keys(data);
  const values = Object.values(data);

  if (monthlyChart) monthlyChart.destroy();

  monthlyChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Monthly Spending',
        data: values,
        backgroundColor: chartColors.map(c => c + '99'),
        borderColor: chartColors,
        borderWidth: 1,
        borderRadius: 8,
        borderSkipped: false
      }]
    },
    options: getChartOptions()
  });
}

function renderInsights() {
  const container = document.getElementById('insightsList');
  if (!container) return;

  const insights = generateInsights();
  container.innerHTML = insights.map(insight =>
    `<div class="insight-item">${insight}</div>`
  ).join('');
}

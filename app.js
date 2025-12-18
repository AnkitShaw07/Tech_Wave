// ===========================
// Data Storage and State
// ===========================

// Initialize expenses array and monthly allowance (loaded safely)
let expenses = []
let budgets = {} // { Category: Limit }
let monthlyAllowance = 0

// Load state from localStorage with validation
function loadState() {
  try {
    const storedExpenses = JSON.parse(localStorage.getItem("expenses"))
    if (Array.isArray(storedExpenses)) {
      expenses = storedExpenses.map((e) => ({
        id: e.id ?? Date.now(),
        amount: Number(e.amount) || 0,
        category: e.category || "Others",
        date: e.date || new Date().toISOString().slice(0, 10),
        description: e.description || "No description",
      }))
    } else {
      expenses = []
    }

    const storedBudgets = JSON.parse(localStorage.getItem("budgets"))
    budgets = storedBudgets || {}

  } catch (err) {
    console.warn("Failed to parse stored expenses, starting fresh.", err)
    expenses = []
  }

  const m = Number.parseFloat(localStorage.getItem("monthlyAllowance"))
  monthlyAllowance = Number.isFinite(m) ? m : 0
}

// Load persisted state immediately so other code can use it safely
loadState()
checkMonthlyReset()
checkUserOnboarding()

// ===========================
// Onboarding & Monthly Reset
// ===========================

function checkUserOnboarding() {
  const user = localStorage.getItem("userProfile")
  const modal = document.getElementById("welcome-modal")
  const container = document.querySelector(".container")
  const navbar = document.getElementById("navbar")

  if (!user) {
    // New user
    if (modal) {
      modal.classList.add("active")
      if (container) container.classList.add("blur-content")
      if (navbar) navbar.classList.add("blur-content")
    }
  } else {
    // Returning user
    const profile = JSON.parse(user)
    showToast(`Welcome back, ${profile.name}!`, "success")
  }
}

function checkMonthlyReset() {
  const currentMonth = new Date().getMonth()
  const lastActiveMonth = localStorage.getItem("lastActiveMonth")

  // If last active month is different from current month (and exists)
  if (lastActiveMonth !== null && Number(lastActiveMonth) !== currentMonth) {
    // Reset Logic
    archiveExpenses(Number(lastActiveMonth))
    expenses = []
    saveExpenses()
    showToast("New month! Your expenses have been reset.", "success")

    // Notify user via simulated email
    const user = JSON.parse(localStorage.getItem("userProfile") || "{}")
    if (user.email) {
      console.log(`Sending monthly report to ${user.email}...`)
      setTimeout(() => showToast(`Monthly report sent to ${user.email}`, "success"), 2000)
    }
  }

  // Update last active month
  localStorage.setItem("lastActiveMonth", currentMonth)
}

function archiveExpenses(monthIndex) {
  const monthlyHistory = JSON.parse(localStorage.getItem("monthlyHistory") || "{}")
  const monthName = new Date(0, monthIndex).toLocaleString('default', { month: 'long' })

  monthlyHistory[monthName] = expenses
  localStorage.setItem("monthlyHistory", JSON.stringify(monthlyHistory))
}

// Handle Onboarding Form
const onboardingForm = document.getElementById("onboarding-form")
if (onboardingForm) {
  onboardingForm.addEventListener("submit", (e) => {
    e.preventDefault()
    const nameInput = document.getElementById("user-name")
    const emailInput = document.getElementById("user-email")

    const name = nameInput.value.trim()
    const email = emailInput.value.trim()

    if (name) {
      const profile = { name, email }
      localStorage.setItem("userProfile", JSON.stringify(profile))

      // Close modal
      const modal = document.getElementById("welcome-modal")
      const container = document.querySelector(".container")
      const navbar = document.getElementById("navbar")

      if (modal) modal.classList.remove("active")
      if (container) container.classList.remove("blur-content")
      if (navbar) navbar.classList.remove("blur-content")

      showToast(`Welcome, ${name}! Setup complete.`, "success")

      // Send welcome notification
      if (email) {
        setTimeout(() => showToast(`Welcome email sent to ${email}`, "success"), 1500)
      }
    }
  })
}

// Category colors for charts
const categoryColors = {
  Bills: "#3b82f6",
  Food: "#f59e0b",
  Travel: "#8b5cf6",
  Subscriptions: "#ec4899",
  Entertainment: "#10b981",
  Others: "#6366f1",
}

// ===========================
// Navigation Functionality
// ===========================

// Get all navigation links and sections
const navLinks = document.querySelectorAll(".nav-link")
const sections = document.querySelectorAll(".section")
const hamburger = document.querySelector(".hamburger")
const navMenu = document.querySelector(".nav-menu")

// Handle navigation clicks
navLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault()
    const targetSection = link.getAttribute("data-section")

    // Update active states
    navLinks.forEach((l) => l.classList.remove("active"))
    link.classList.add("active")

    // Show target section, hide others
    sections.forEach((section) => {
      if (section.id === targetSection) {
        section.classList.add("active")
      } else {
        section.classList.remove("active")
      }
    })

    // Close mobile menu
    navMenu.classList.remove("active")
    hamburger.classList.remove("active")
  })
})

// Hamburger menu toggle
if (hamburger && navMenu) {
  hamburger.addEventListener("click", () => {
    hamburger.classList.toggle("active")
    navMenu.classList.toggle("active")
  })
}

// ===========================
// Allowance Management
// ===========================

const allowanceInput = document.getElementById("monthly-allowance")
const setAllowanceBtn = document.getElementById("set-allowance-btn")

// Load allowance on page load
if (allowanceInput) allowanceInput.value = monthlyAllowance

// Set monthly allowance
if (setAllowanceBtn) {
  setAllowanceBtn.addEventListener("click", () => {
    if (!allowanceInput) {
      showToast("Allowance input not found on the page.", "error")
      return
    }

    const amount = Number.parseFloat(allowanceInput.value)

    if (isNaN(amount) || amount <= 0) {
      showToast("Please enter a valid amount", "error")
      return
    }

    monthlyAllowance = amount
    localStorage.setItem("monthlyAllowance", monthlyAllowance)
    updateDashboard()
    showToast("Monthly allowance updated successfully!", "success")
  })
}

// ===========================
// Expense Form Handling
// ===========================

const expenseForm = document.getElementById("expense-form")
const expenseAmountInput = document.getElementById("expense-amount")
const expenseCategoryInput = document.getElementById("expense-category")
const expenseDateInput = document.getElementById("expense-date")
const expenseDescriptionInput = document.getElementById("expense-description")

// Set default date to today
if (expenseDateInput) expenseDateInput.valueAsDate = new Date()

// Handle form submission
if (expenseForm) {
  expenseForm.addEventListener("submit", (e) => {
    e.preventDefault()
    if (!expenseAmountInput || !expenseCategoryInput || !expenseDateInput || !expenseDescriptionInput) {
      showToast("Form inputs are missing from the page.", "error")
      return
    }

    const amount = Number.parseFloat(expenseAmountInput.value)
    const category = expenseCategoryInput.value
    const date = expenseDateInput.value
    const description = expenseDescriptionInput.value.trim()

    // Validate inputs
    if (isNaN(amount) || amount <= 0) {
      showToast("Please enter a valid amount", "error")
      return
    }

    if (!category) {
      showToast("Please select a category", "error")
      return
    }

    if (!date) {
      showToast("Please select a date", "error")
      return
    }

    // Create expense object
    const expense = {
      id: Date.now(),
      amount: amount,
      category: category,
      date: date,
      description: description || "No description",
    }

    // Add to expenses array
    expenses.push(expense)
    saveExpenses()

    // Reset form
    expenseForm.reset()
    expenseDateInput.valueAsDate = new Date()

    // Update UI
    updateDashboard()
    renderExpenses()
    showToast("Expense added successfully!", "success")

    // Navigate to dashboard
    const dashboardLink = document.querySelector('[data-section="dashboard"]')
    if (dashboardLink) dashboardLink.click()
  })
}

// ===========================
// Expense Filtering
// ===========================

const filterCategorySelect = document.getElementById("filter-category")
const historyMonthSelect = document.getElementById("history-month-select")

if (filterCategorySelect) {
  filterCategorySelect.addEventListener("change", () => {
    renderExpenses()
  })
}

if (historyMonthSelect) {
  historyMonthSelect.addEventListener("change", () => {
    renderExpenses()
    // Optional: Update charts based on selected month?
    // For now, we only update the list as per requirements for "History"
  })
}

// Load archived months into select
function loadArchivedMonths() {
  if (!historyMonthSelect) return

  const monthlyHistory = JSON.parse(localStorage.getItem("monthlyHistory") || "{}")
  const archivedMonths = Object.keys(monthlyHistory).reverse() // Newest first

  // Clear existing options except first
  while (historyMonthSelect.options.length > 1) {
    historyMonthSelect.remove(1)
  }

  archivedMonths.forEach(month => {
    const option = document.createElement("option")
    option.value = month
    option.textContent = month
    historyMonthSelect.appendChild(option)
  })
}

// ===========================
// Data Management
// ===========================

// Save expenses to localStorage
function saveExpenses() {
  try {
    if (!Array.isArray(expenses)) expenses = []
    localStorage.setItem("expenses", JSON.stringify(expenses))
    // We don't save to history here, that happens on reset
  } catch (err) {
    console.warn("Failed to save expenses to localStorage", err)
  }
}

// Calculate total spent
function calculateTotalSpent() {
  return expenses.reduce((total, expense) => total + (Number(expense.amount) || 0), 0)
}

// Calculate spending by category
function calculateCategorySpending() {
  const categoryTotals = {}

  expenses.forEach((expense) => {
    const amt = Number(expense.amount) || 0
    if (categoryTotals[expense.category]) {
      categoryTotals[expense.category] += amt
    } else {
      categoryTotals[expense.category] = amt
    }
  })

  return categoryTotals
}

// ===========================
// Dashboard Updates
// ===========================

function updateDashboard() {
  const totalSpent = calculateTotalSpent()
  const remaining = monthlyAllowance - totalSpent

  // Update summary cards
  const totalAllowanceEl = document.getElementById("total-allowance")
  const totalSpentEl = document.getElementById("total-spent")
  const remainingEl = document.getElementById("remaining-balance")
  if (totalAllowanceEl) totalAllowanceEl.textContent = `₹${monthlyAllowance.toFixed(2)}`
  if (totalSpentEl) totalSpentEl.textContent = `₹${totalSpent.toFixed(2)}`
  if (remainingEl) remainingEl.textContent = `₹${remaining.toFixed(2)}`


  // Update charts
  renderCategoryChart()
  renderPieChart()
  renderHeatmap()
  renderBudgets()
}

// ===========================
// Heatmap Rendering
// ===========================
let heatmapDate = new Date()

function renderHeatmap() {
  const container = document.getElementById("expense-heatmap")
  const label = document.getElementById("heatmap-month-label")
  if (!container || !label) return

  container.innerHTML = ""

  // Update Label
  label.textContent = heatmapDate.toLocaleDateString('default', { month: 'long', year: 'numeric' })

  // Get days in month
  const year = heatmapDate.getFullYear()
  const month = heatmapDate.getMonth()
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const daysInMonth = lastDay.getDate()
  const startDayOfWeek = firstDay.getDay() // 0 = Sunday

  // Get expenses for this month
  // Note: For now we only have 'expenses' which is current month. 
  // If viewing past history, we'd need to switch source. 
  // For simplicity, heatmap shows current expenses + archived if selected in future.
  // Currently, we'll just filter global 'expenses' for this month if it matches current.
  // OR simplify: Just show 'expenses' filtered by date.

  const relevantExpenses = expenses.filter(e => {
    const d = new Date(e.date)
    return d.getMonth() === month && d.getFullYear() === year
  })

  // Calculate daily totals
  const dailyTotals = {}
  relevantExpenses.forEach(e => {
    const day = new Date(e.date).getDate()
    dailyTotals[day] = (dailyTotals[day] || 0) + e.amount
  })

  // Determine max for intensity
  const maxSpend = Math.max(...Object.values(dailyTotals), 100) // Avoid div by 0

  // Fill Calendar
  // Empty slots for start of month
  for (let i = 0; i < startDayOfWeek; i++) {
    const empty = document.createElement("div")
    container.appendChild(empty)
  }

  // Days
  for (let i = 1; i <= daysInMonth; i++) {
    const dayEl = document.createElement("div")
    dayEl.className = "heatmap-day"
    dayEl.textContent = i

    if (dailyTotals[i]) {
      const amount = dailyTotals[i]
      const intensity = Math.min(Math.ceil((amount / maxSpend) * 5), 5)
      dayEl.classList.add(`intensity-${intensity}`)
      dayEl.title = `Spent: ₹${amount.toFixed(2)}`
    } else {
      dayEl.classList.add("intensity-0")
    }

    container.appendChild(dayEl)
  }
}

// Heatmap Navigation
const prevMonthBtn = document.getElementById("prev-month-btn")
const nextMonthBtn = document.getElementById("next-month-btn")

if (prevMonthBtn) prevMonthBtn.addEventListener("click", () => {
  heatmapDate.setMonth(heatmapDate.getMonth() - 1)
  renderHeatmap()
})

if (nextMonthBtn) nextMonthBtn.addEventListener("click", () => {
  heatmapDate.setMonth(heatmapDate.getMonth() + 1)
  renderHeatmap()
})


// ===========================
// Budget Logic
// ===========================

const budgetForm = document.getElementById("budget-form")
if (budgetForm) {
  budgetForm.addEventListener("submit", (e) => {
    e.preventDefault()
    const cat = document.getElementById("budget-category").value
    const amt = Number(document.getElementById("budget-amount").value)

    if (cat && amt > 0) {
      budgets[cat] = amt
      localStorage.setItem("budgets", JSON.stringify(budgets))
      renderBudgets()
      showToast(`Budget for ${cat} set to ₹${amt}`, "success")
    }
  })
}

function renderBudgets() {
  const list = document.getElementById("budget-list")
  if (!list) return
  list.innerHTML = ""

  const categoryTotals = calculateCategorySpending()

  // Sort budgets by category name or amount?
  Object.entries(budgets).forEach(([cat, limit]) => {
    const spent = categoryTotals[cat] || 0
    const percentage = Math.min((spent / limit) * 100, 100)
    let statusClass = ""
    if (percentage >= 100) statusClass = "danger"
    else if (percentage >= 80) statusClass = "warning"

    const item = document.createElement("div")
    item.className = "budget-item"
    item.innerHTML = `
            <div class="budget-header">
                <strong>${cat}</strong>
                <span>₹${spent.toFixed(0)} / ₹${limit}</span>
            </div>
            <div class="progress-bar-bg">
                <div class="progress-bar-fill ${statusClass}" style="width: ${percentage}%"></div>
            </div>
            <div style="font-size: 0.8rem; margin-top: 0.5rem; color: #94a3b8;">
                ${percentage.toFixed(0)}% used
            </div>
        `
    list.appendChild(item)
  })

  if (Object.keys(budgets).length === 0) {
    list.innerHTML = `<p style="color: #cbd5e1; text-align: center; grid-column: 1/-1;">No budgets set yet.</p>`
  }
}

// ===========================
// Category Bar Chart
// ===========================

function renderCategoryChart() {
  const chartContainer = document.getElementById("category-chart")
  if (!chartContainer) return
  chartContainer.innerHTML = ""

  const categoryTotals = calculateCategorySpending()
  const totalSpent = calculateTotalSpent()

  if (totalSpent === 0) {
    chartContainer.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">No expenses yet</p>'
    return
  }

  // Sort categories by amount
  const sortedCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])

  sortedCategories.forEach(([category, amount]) => {
    const percentage = (amount / totalSpent) * 100

    const barContainer = document.createElement("div")
    barContainer.className = "chart-bar-container"

    barContainer.innerHTML = `
            <div class="chart-bar-label">
                <span>${category}</span>
                <span>₹${amount.toFixed(2)}</span>
            </div>
            <div class="chart-bar-wrapper">
                <div class="chart-bar" style="width: ${percentage}%; background-color: ${categoryColors[category] || '#999'}">
                    ${percentage.toFixed(1)}%
                </div> 
            </div>
        `

    chartContainer.appendChild(barContainer)
  })
}

// ===========================
// Pie Chart (CSS-based)
// ===========================

function renderPieChart() {
  const pieChart = document.getElementById("pie-chart")
  const legend = document.getElementById("chart-legend")
  if (!pieChart || !legend) return

  pieChart.innerHTML = ""
  legend.innerHTML = ""

  const categoryTotals = calculateCategorySpending()
  const totalSpent = calculateTotalSpent()

  if (totalSpent === 0) {
    pieChart.innerHTML =
      '<p style="text-align: center; color: var(--text-secondary); line-height: 200px;">No expenses yet</p>'
    return
  }

  // Create conic gradient for pie chart
  const gradientStops = []
  let currentPercentage = 0

  Object.entries(categoryTotals).forEach(([category, amount]) => {
    const percentage = (amount / totalSpent) * 100
    const color = categoryColors[category] || '#999'

    gradientStops.push(`${color} ${currentPercentage}% ${currentPercentage + percentage}%`)
    currentPercentage += percentage

    // Add to legend
    const legendItem = document.createElement("div")
    legendItem.className = "legend-item"
    legendItem.innerHTML = `
            <div class="legend-color" style="background-color: ${color}"></div>
            <span class="legend-text">${category}</span>
            <span class="legend-value">₹${amount.toFixed(2)}</span>
        `
    legend.appendChild(legendItem)
  })

  pieChart.style.background = `conic-gradient(${gradientStops.join(", ")})`
}

// ===========================
// Expense List Rendering
// ===========================

function renderExpenses() {
  const expenseList = document.getElementById("expense-list")
  const filterCategory = filterCategorySelect ? filterCategorySelect.value : "all"
  if (!expenseList) return

  // Determine source of expenses
  let sourceExpenses = expenses

  if (historyMonthSelect && historyMonthSelect.value !== "current") {
    const monthlyHistory = JSON.parse(localStorage.getItem("monthlyHistory") || "{}")
    sourceExpenses = monthlyHistory[historyMonthSelect.value] || []
  }

  // Filter expenses
  let filteredExpenses = sourceExpenses
  if (filterCategory !== "all") {
    filteredExpenses = sourceExpenses.filter((expense) => expense.category === filterCategory)
  }

  // Sort by date (newest first)
  filteredExpenses.sort((a, b) => new Date(b.date) - new Date(a.date))

  // Clear list
  expenseList.innerHTML = ""

  // Show empty state if no expenses
  if (filteredExpenses.length === 0) {
    expenseList.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📭</div>
                <h3>No expenses found</h3>
                <p>Start tracking your expenses by adding one!</p>
            </div>
        `
    return
  }

  // Render each expense
  filteredExpenses.forEach((expense) => {
    const expenseItem = document.createElement("div")
    expenseItem.className = "expense-item"

    const formattedDate = new Date(expense.date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })

    const safeCategory = expense.category || "Others"
    const displayAmount = Number(expense.amount) || 0
    const safeDescription = expense.description || "No description"

    expenseItem.innerHTML = `
            <div class="expense-details">
                <div class="expense-header">
                    <span class="category-badge category-${safeCategory.toLowerCase()}">${safeCategory}</span>
                </div>
                <div class="expense-description">${safeDescription}</div>
                <div class="expense-date">${formattedDate}</div>
            </div>
            <div class="expense-amount-section">
                <div class="expense-amount">₹${displayAmount.toFixed(2)}</div>
                <button class="delete-btn" onclick="deleteExpense(${expense.id})">🗑</button>
            </div>
        `

    expenseList.appendChild(expenseItem)
  })
}

// ===========================
// Delete Functionality
// ===========================

function deleteExpense(id) {
  if (confirm("Are you sure you want to delete this expense?")) {
    expenses = expenses.filter((expense) => expense.id !== id)
    saveExpenses()
    updateDashboard()
    renderExpenses()
    showToast("Expense deleted successfully!", "success")
  }
}

// Clear all data
const clearAllBtn = document.getElementById("clear-all-btn")
if (clearAllBtn) {
  clearAllBtn.addEventListener("click", () => {
    if (confirm("Are you sure you want to clear all data? This action cannot be undone.")) {
      expenses = []
      monthlyAllowance = 0
      localStorage.removeItem("expenses")
      localStorage.removeItem("monthlyAllowance")
      if (allowanceInput) allowanceInput.value = ""
      updateDashboard()
      renderExpenses()
      showToast("All data cleared successfully!", "success")
    }
  })
}

// ===========================
// Toast Notifications
// ===========================

function showToast(message, type = "success") {
  const toast = document.getElementById("toast")
  if (!toast) return
  toast.textContent = message
  toast.className = `toast ${type}`

  // Show toast
  setTimeout(() => {
    toast.classList.add("show")
  }, 100)

  // Hide toast after 3 seconds
  setTimeout(() => {
    toast.classList.remove("show")
  }, 3000)
}

// ===========================
// Initialize App
// ===========================

function initApp() {
  loadArchivedMonths()
  updateDashboard()
  renderExpenses()
}

// Run initialization when page loads
document.addEventListener("DOMContentLoaded", initApp)

const form = document.getElementById("expenseForm");
const transactionList = document.getElementById("transactionList");

const monthFilter = document.getElementById("monthFilter");
const searchInput = document.getElementById("searchInput");
const typeFilter = document.getElementById("typeFilter");
const categoryFilter = document.getElementById("categoryFilter");

let transactions = JSON.parse(
    localStorage.getItem("transactions") || "[]"
);

let budgets = JSON.parse(
    localStorage.getItem("budgets") || "{}"
);

let editingId = null;

const today = new Date();
const currentMonth =
    today.getFullYear() + "-" +
    String(today.getMonth() + 1).padStart(2, "0");

monthFilter.value = currentMonth;
document.getElementById("date").value =
    today.toISOString().slice(0, 10);


// SAVE DATA

function saveTransactions() {
    localStorage.setItem(
        "transactions",
        JSON.stringify(transactions)
    );
}

function saveBudgets() {
    localStorage.setItem(
        "budgets",
        JSON.stringify(budgets)
    );
}


// GET SELECTED MONTH

function getSelectedMonth() {
    return monthFilter.value || currentMonth;
}


// ADD OR UPDATE TRANSACTION

form.addEventListener("submit", function(event) {
    event.preventDefault();

    const title = document.getElementById("title").value.trim();
    const amount = Number(document.getElementById("amount").value);
    const type = document.getElementById("type").value;
    const category = document.getElementById("category").value;
    const date = document.getElementById("date").value;

    if (!title || !Number.isFinite(amount) ||
        amount <= 0 || !date) {
        alert("Please enter valid transaction details.");
        return;
    }

    const transaction = {
        id: editingId || Date.now(),
        title: title,
        amount: amount,
        type: type,
        category: category,
        date: date
    };

    if (editingId !== null) {
        const index = transactions.findIndex(
            item => item.id === editingId
        );

        if (index !== -1) {
            transactions[index] = transaction;
        }
    } else {
        transactions.push(transaction);
    }

    saveTransactions();

    resetForm();
    renderApp();
});


// RESET FORM

function resetForm() {
    editingId = null;

    form.reset();

    document.getElementById("formHeading").textContent =
        "Add Transaction";

    document.getElementById("submitBtn").textContent =
        "Add Transaction";

    document.getElementById("cancelBtn").hidden = true;
}


// EDIT TRANSACTION

function editTransaction(id) {
    const item = transactions.find(
        transaction => transaction.id === id
    );

    if (!item) return;

    editingId = id;

    document.getElementById("title").value = item.title;
    document.getElementById("amount").value = item.amount;
    document.getElementById("type").value = item.type;
    document.getElementById("category").value = item.category;
    document.getElementById("date").value = item.date;

    document.getElementById("formHeading").textContent =
        "Edit Transaction";

    document.getElementById("submitBtn").textContent =
        "Update Transaction";

    document.getElementById("cancelBtn").hidden = false;

    form.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}


// CANCEL EDIT

document.getElementById("cancelBtn").addEventListener(
    "click",
    resetForm
);


// DELETE TRANSACTION

function deleteTransaction(id) {
    if (!confirm("Are you sure you want to delete this transaction?")) {
        return;
    }

    transactions = transactions.filter(
        item => item.id !== id
    );

    if (editingId === id) {
        resetForm();
    }

    saveTransactions();
    renderApp();
}


// FILTER TRANSACTIONS

function getFilteredTransactions() {
    const month = getSelectedMonth();
    const search = searchInput.value.toLowerCase().trim();
    const type = typeFilter.value;
    const category = categoryFilter.value;

    return transactions
        .filter(item => {
            return item.date.startsWith(month);
        })
        .filter(item => {
            return item.title.toLowerCase().includes(search);
        })
        .filter(item => {
            return type === "all" || item.type === type;
        })
        .filter(item => {
            return category === "all" ||
                item.category === category;
        })
        .sort((a, b) => b.date.localeCompare(a.date));
}


// DISPLAY TRANSACTIONS

function displayTransactions() {
    const filtered = getFilteredTransactions();

    transactionList.innerHTML = "";

    document.getElementById("transactionCount").textContent =
        filtered.length + " transactions";

    if (filtered.length === 0) {
        transactionList.innerHTML =
            '<p class="empty-message">No matching transactions found.</p>';
        return;
    }

    filtered.forEach(item => {
        const div = document.createElement("div");
        div.className = "transaction";

        const details = document.createElement("div");
        details.className = "transaction-details";

        const heading = document.createElement("strong");
        heading.textContent = item.title;

        const info = document.createElement("p");
        info.textContent =
            item.category + " | " + item.date;

        details.append(heading, info);

        const amount = document.createElement("strong");

        amount.className =
            "transaction-amount " +
            (item.type === "income"
                ? "income-text"
                : "expense-text");

        amount.textContent =
            (item.type === "income" ? "+" : "-") +
            formatMoney(item.amount);

        const actions = document.createElement("div");
        actions.className = "transaction-actions";

        const editButton = document.createElement("button");
        editButton.className = "edit-btn";
        editButton.textContent = "Edit";

        editButton.addEventListener("click", () => {
            editTransaction(item.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", () => {
            deleteTransaction(item.id);
        });

        actions.append(editButton, deleteButton);

        div.append(details, amount, actions);

        transactionList.appendChild(div);
    });
}


// FORMAT CURRENCY

function formatMoney(amount) {
    return "₹" + Number(amount).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}


// UPDATE SUMMARY

function updateSummary() {
    const month = getSelectedMonth();

    const monthlyTransactions = transactions.filter(
        item => item.date.startsWith(month)
    );

    let income = 0;
    let expense = 0;

    monthlyTransactions.forEach(item => {
        if (item.type === "income") {
            income += item.amount;
        } else {
            expense += item.amount;
        }
    });

    document.getElementById("income").textContent =
        formatMoney(income);

    document.getElementById("expense").textContent =
        formatMoney(expense);

    document.getElementById("balance").textContent =
        formatMoney(income - expense);
}


// SET MONTHLY BUDGET

document.getElementById("budgetBtn").addEventListener(
    "click",
    function() {
        const amount = Number(
            document.getElementById("budgetInput").value
        );

        if (!Number.isFinite(amount) || amount <= 0) {
            alert("Please enter a valid budget amount.");
            return;
        }

        budgets[getSelectedMonth()] = amount;

        saveBudgets();
        updateBudget();

        document.getElementById("budgetInput").value = "";
    }
);


// UPDATE BUDGET DISPLAY

function updateBudget() {
    const month = getSelectedMonth();
    const budget = budgets[month] || 0;

    const expenses = transactions
        .filter(item =>
            item.date.startsWith(month) &&
            item.type === "expense"
        )
        .reduce((total, item) => total + item.amount, 0);

    const progress = document.getElementById("budgetProgress");
    const details = document.getElementById("budgetDetails");
    const warning = document.getElementById("budgetWarning");
    const status = document.getElementById("budgetStatus");

    if (budget <= 0) {
        progress.style.width = "0%";
        status.textContent = "No budget set";
        details.textContent = "Set a budget to track your spending.";
        warning.textContent = "";
        return;
    }

    const percentage = (expenses / budget) * 100;
    const remaining = budget - expenses;

    progress.style.width = Math.min(percentage, 100) + "%";

    status.textContent =
        percentage.toFixed(1) + "% used";

    details.textContent =
        "Spent: " + formatMoney(expenses) +
        " | Budget: " + formatMoney(budget) +
        " | " +
        (remaining >= 0
            ? "Remaining: " + formatMoney(remaining)
            : "Exceeded by: " + formatMoney(Math.abs(remaining)));

    if (percentage >= 100) {
        progress.style.background = "#dc3545";
        warning.textContent = "Warning: Your monthly budget has been exceeded!";
    } else if (percentage >= 80) {
        progress.style.background = "#e6a23c";
        warning.textContent = "Alert: You are close to your budget limit.";
    } else {
        progress.style.background = "#198754";
        warning.textContent = "";
    }
}


// EXPENSE CATEGORY CHART

function drawChart() {
    const canvas = document.getElementById("expenseChart");
    const ctx = canvas.getContext("2d");
    const legend = document.getElementById("chartLegend");

    const rect = canvas.getBoundingClientRect();
    const width = Math.max(rect.width, 200);
    const height = 260;
    const dpr = window.devicePixelRatio || 1;

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    legend.innerHTML = "";

    const categoryTotals = {};

    transactions
        .filter(item =>
            item.date.startsWith(getSelectedMonth()) &&
            item.type === "expense"
        )
        .forEach(item => {
            categoryTotals[item.category] =
                (categoryTotals[item.category] || 0) +
                item.amount;
        });

    const entries = Object.entries(categoryTotals);
    const total = entries.reduce(
        (sum, item) => sum + item[1], 0
    );

    if (total === 0) {
        ctx.fillStyle = "#888";
        ctx.font = "14px Arial";
        ctx.textAlign = "center";
        ctx.fillText("No expense data available", width / 2, 130);
        return;
    }

    const colors = [
        "#253b80", "#198754", "#dc3545",
        "#e6a23c", "#7952b3", "#17a2b8",
        "#fd7e14", "#6c757d", "#d63384"
    ];

    const centerX = width / 2;
    const centerY = 125;
    const radius = 90;

    let startAngle = -Math.PI / 2;

    entries.forEach(([category, amount], index) => {
        const slice = (amount / total) * Math.PI * 2;
        const color = colors[index % colors.length];

        ctx.beginPath();
        ctx.moveTo(centerX, centerY);

        ctx.arc(
            centerX,
            centerY,
            radius,
            startAngle,
            startAngle + slice
        );

        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();

        startAngle += slice;

        const legendItem = document.createElement("div");
        legendItem.className = "legend-item";

        const colorBox = document.createElement("span");
        colorBox.className = "legend-color";
        colorBox.style.background = color;

        const label = document.createElement("span");
        label.textContent =
            category + ": " + formatMoney(amount);

        legendItem.append(colorBox, label);
        legend.appendChild(legendItem);
    });
}


// EXPORT CSV

document.getElementById("exportBtn").addEventListener(
    "click",
    function() {
        const data = transactions.filter(
            item => item.date.startsWith(getSelectedMonth())
        );

        if (data.length === 0) {
            alert("No transactions available to export.");
            return;
        }

        const rows = [
            ["Title", "Amount", "Type", "Category", "Date"],
            ...data.map(item => [
                item.title,
                item.amount,
                item.type,
                item.category,
                item.date
            ])
        ];

        const csv = rows.map(row =>
            row.map(value =>
                '"' + String(value).replace(/"/g, '""') + '"'
            ).join(",")
        ).join("\r\n");

        const blob = new Blob(
            ["\uFEFF" + csv],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.download = "expenses-" + getSelectedMonth() + ".csv";

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);
    }
);


// FILTER EVENT LISTENERS

monthFilter.addEventListener("change", renderApp);

searchInput.addEventListener("input", displayTransactions);

typeFilter.addEventListener("change", displayTransactions);

categoryFilter.addEventListener("change", displayTransactions);


// RENDER ALL APPLICATION FEATURES

function renderApp() {
    updateSummary();
    updateBudget();
    displayTransactions();
    drawChart();
}


// INITIAL LOAD

renderApp();

window.addEventListener("resize", drawChart);


/* =========================
   GET HTML ELEMENTS
========================= */

const form = document.getElementById("transaction-form");

const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const balanceElement = document.getElementById("total-balance");
const incomeElement = document.getElementById("total-income");
const expenseElement = document.getElementById("total-expenses");

const transactionList = document.getElementById("transaction-list");

const searchInput = document.getElementById("search");
const filterInput = document.getElementById("filter");
let categoryChart = null;
let monthlyChart = null;


/* =========================
   LOAD SAVED TRANSACTIONS
========================= */

function loadTransactions() {

    try {
        const savedData = localStorage.getItem("transactions");

        if (!savedData) {
            return [];
        }

        const parsedData = JSON.parse(savedData);

        if (!Array.isArray(parsedData)) {
            return [];
        }

        return parsedData.filter(function(transaction) {

            return (
                transaction &&
                typeof transaction.id === "number" &&
                typeof transaction.description === "string" &&
                Number.isFinite(transaction.amount) &&
                transaction.amount > 0 &&
                ["income", "expense"].includes(transaction.type) &&
                typeof transaction.category === "string" &&
                typeof transaction.date === "string"
            );

        });

    } catch (error) {
        console.error("Unable to load transactions:", error);
        return [];
    }
}

let transactions = loadTransactions();


/* =========================
   SAVE TRANSACTIONS
========================= */

function saveTransactions() {

    try {

        localStorage.setItem(
            "transactions",
            JSON.stringify(transactions)
        );

    } catch (error) {

        console.error("Unable to save transactions:", error);
        alert("Could not save data. Browser storage may be full or unavailable.");

    }
}


/* =========================
   CURRENCY FORMAT
========================= */

function formatCurrency(amount) {

    return new Intl.NumberFormat("en-IN", {

        style: "currency",
        currency: "INR"

    }).format(amount);

}


/* =========================
   ADD TRANSACTION
========================= */

form.addEventListener("submit", function(event) {

    event.preventDefault();

    const description = descriptionInput.value.trim();

    const amount = Number(amountInput.value);

    const type = typeInput.value;

    const category = categoryInput.value;

    const date = dateInput.value;


    // Validate input

    if (
        !description ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !date
    ) {

        alert("Please enter valid transaction details.");

        return;

    }


    // Create transaction object

    const transaction = {

        id: Date.now(),

        description: description,

        amount: amount,

        type: type,

        category: category,

        date: date

    };


    // Add to array

    transactions.push(transaction);


    // Save and update

    saveTransactions();

    updateDashboard();


    // Reset form

    form.reset();

    dateInput.value = getToday();

});


/* =========================
   TODAY'S DATE
========================= */

function getToday() {

    const today = new Date();

    const year = today.getFullYear();

    const month = String(today.getMonth() + 1).padStart(2, "0");

    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


/* =========================
   UPDATE DASHBOARD
========================= */

function updateDashboard() {

    let totalIncome = 0;

    let totalExpenses = 0;


    transactions.forEach(function(transaction) {

        if (transaction.type === "income") {

            totalIncome += transaction.amount;

        } else {

            totalExpenses += transaction.amount;

        }

    });


    const balance = totalIncome - totalExpenses;


    // Update summary cards

    balanceElement.textContent = formatCurrency(balance);

    incomeElement.textContent = formatCurrency(totalIncome);

    expenseElement.textContent = formatCurrency(totalExpenses);


    // Update transaction history

    displayTransactions();
    updateCharts();

}


/* =========================
   DISPLAY TRANSACTIONS
========================= */

function displayTransactions() {

    const searchText = searchInput.value.toLowerCase().trim();

    const selectedFilter = filterInput.value;


    // Search and filter

    const filteredTransactions = transactions.filter(

        function(transaction) {

            const matchesSearch =

                transaction.description.toLowerCase().includes(searchText) ||

                transaction.category.toLowerCase().includes(searchText);


            const matchesFilter =

                selectedFilter === "all" ||

                transaction.type === selectedFilter;


            return matchesSearch && matchesFilter;

        }

    );


    // Clear old content

    transactionList.innerHTML = "";


    // Check empty results

    if (filteredTransactions.length === 0) {

        const message = document.createElement("p");

        message.className = "empty-message";

        message.textContent = transactions.length === 0
            ? "No transactions yet."
            : "No matching transactions found.";

        transactionList.appendChild(message);

        return;

    }


    // Display each transaction

    filteredTransactions.forEach(function(transaction) {


        const item = document.createElement("div");

        item.className = "transaction-item";


        // Transaction details

        const details = document.createElement("div");


        const title = document.createElement("h3");

        title.textContent = transaction.description;


        const info = document.createElement("p");

        info.textContent =

            transaction.category + " | " + transaction.date;


        details.appendChild(title);

        details.appendChild(info);


        // Transaction actions

        const actions = document.createElement("div");

        actions.className = "transaction-actions";


        // Amount

        const amount = document.createElement("span");

        const sign = transaction.type === "income" ? "+" : "-";


        amount.textContent =

            sign + formatCurrency(transaction.amount);


        amount.className = transaction.type;


        // Delete button

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";

        deleteButton.className = "delete-btn";

        deleteButton.dataset.id = transaction.id;


        // Add elements

        actions.appendChild(amount);

        actions.appendChild(deleteButton);


        item.appendChild(details);

        item.appendChild(actions);


        transactionList.appendChild(item);

    });

}


/* =========================
   SEARCH TRANSACTIONS
========================= */

searchInput.addEventListener("input", function() {

    displayTransactions();

});


/* =========================
   FILTER TRANSACTIONS
========================= */

filterInput.addEventListener("change", function() {

    displayTransactions();

});


/* =========================
   DELETE TRANSACTION
   EVENT DELEGATION
========================= */

transactionList.addEventListener("click", function(event) {

    if (event.target.classList.contains("delete-btn")) {

        const id = Number(event.target.dataset.id);


        // Remove selected transaction

        transactions = transactions.filter(

            function(transaction) {

                return transaction.id !== id;

            }

        );


        // Save updated array

        saveTransactions();


        // Refresh dashboard

        updateDashboard();

    }

});


/* =========================
   INITIALIZE APPLICATION
========================= */

dateInput.value = getToday();

updateDashboard();

/* =========================
   UPDATE ANALYTICS CHARTS
========================= */

function updateCharts() {

    updateCategoryChart();

    updateMonthlyChart();

}


/* =========================
   CATEGORY EXPENSE CHART
========================= */

function updateCategoryChart() {

    const categoryTotals = {};

    transactions.forEach(function(transaction) {

        if (transaction.type === "expense") {

            categoryTotals[transaction.category] =
                (categoryTotals[transaction.category] || 0)
                + transaction.amount;

        }

    });

    const categories = Object.keys(categoryTotals);

    const amounts = Object.values(categoryTotals);

    const ctx = document.getElementById("category-chart");

    if (categoryChart) {
        categoryChart.destroy();
        categoryChart = null;
    }

    categoryChart = new Chart(ctx, {

        type: "doughnut",

        data: {

            labels: categories,

            datasets: [{

                data: amounts,

                backgroundColor: [
                    "#2563eb",
                    "#16a34a",
                    "#f59e0b",
                    "#dc2626",
                    "#9333ea",
                    "#64748b"
                ],

                borderWidth: 2

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: true,

            plugins: {

                legend: {
                    position: "bottom"
                }

            }

        }

    });

}


/* =========================
   MONTHLY INCOME VS EXPENSE
========================= */

function updateMonthlyChart() {

    const today = new Date();

    const months = [];

    const incomeData = [];

    const expenseData = [];


    // Get previous 5 months and current month

    for (let i = 5; i >= 0; i--) {

        const monthDate = new Date(
            today.getFullYear(),
            today.getMonth() - i,
            1
        );

        const month = monthDate.getMonth();

        const year = monthDate.getFullYear();

        months.push({

            label: monthDate.toLocaleDateString(
                "en-IN",
                {
                    month: "short",
                    year: "2-digit"
                }
            ),

            month: month,

            year: year

        });

    }


    // Calculate totals for each month

    months.forEach(function(monthInfo) {

        let income = 0;

        let expense = 0;

        transactions.forEach(function(transaction) {

            const transactionDate =
                new Date(transaction.date + "T00:00:00");

            if (
                transactionDate.getMonth() === monthInfo.month &&
                transactionDate.getFullYear() === monthInfo.year
            ) {

                if (transaction.type === "income") {

                    income += transaction.amount;

                } else {

                    expense += transaction.amount;

                }

            }

        });

        incomeData.push(income);

        expenseData.push(expense);

    });


    const ctx = document.getElementById("monthly-chart");

    if (monthlyChart) {
        monthlyChart.destroy();
        monthlyChart = null;
    }

    monthlyChart = new Chart(ctx, {

        type: "bar",

        data: {

            labels: months.map(function(month) {
                return month.label;
            }),

            datasets: [

                {
                    label: "Income",
                    data: incomeData,
                    backgroundColor: "#16a34a"
                },

                {
                    label: "Expenses",
                    data: expenseData,
                    backgroundColor: "#dc2626"
                }

            ]

        },

        options: {

            responsive: true,

            scales: {

                y: {
                    beginAtZero: true
                }

            }

        }

    });

}




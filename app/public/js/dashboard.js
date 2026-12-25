(function () {
    "use strict";

    const chartInstances = new Map();

    let pendingFrame = null;

    const colors = {
        navy: "#102a43",
        blue: "#1769aa",
        cyan: "#00aeef",
        muted: "#555e68",
        grid: "#e6ebf0",
        white: "#ffffff"
    };

    // Destroy existing chart instances
    function destroyCharts() {
        if (pendingFrame !== null) {
            cancelAnimationFrame(pendingFrame);
            pendingFrame = null;
        }

        chartInstances.forEach(chart => {
            chart.destroy();
        });

        chartInstances.clear();
    }

    // Read chart data supplied by Handlebars
    function readChartData(canvas) {
        return JSON.parse(canvas.dataset.chart);
    }

    // Global Performance Trend
    function createPerformanceChart() {
        const canvas =
            document.getElementById("performanceChart");

        if (!canvas) return;

        const existingChart = Chart.getChart(canvas);

        if (existingChart) {
            existingChart.destroy();
        }

        const data = readChartData(canvas);

        const chart = new Chart(canvas, {
            type: "line",

            data: {
                labels: data.labels,

                datasets: [
                    {
                        label: "Rmax",
                        data: data.rmax,

                        borderColor: colors.blue,
                        backgroundColor: "rgba(23,105,170,0.07)",

                        borderWidth: 2.5,

                        pointRadius: 3,
                        pointHoverRadius: 5,
                        pointBackgroundColor: colors.blue,

                        tension: 0.25,
                        fill: true
                    },
                    {
                        label: "Rpeak",
                        data: data.rpeak,

                        borderColor: colors.cyan,
                        backgroundColor: colors.cyan,

                        borderWidth: 2.5,

                        pointRadius: 3,
                        pointHoverRadius: 5,
                        pointBackgroundColor: colors.cyan,

                        tension: 0.25,
                        fill: false
                    }
                ]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: false,
                resizeDelay: 100,

                interaction: {
                    mode: "index",
                    intersect: false
                },

                plugins: {
                    legend: {
                        position: "bottom",

                        labels: {
                            usePointStyle: true,
                            boxWidth: 8,
                            boxHeight: 8,
                            padding: 18
                        }
                    },

                    tooltip: {
                        callbacks: {
                            label(context) {
                                return (
                                    context.dataset.label +
                                    ": " +
                                    context.parsed.y.toFixed(3) +
                                    " ZFlop/s"
                                );
                            }
                        }
                    }
                },

                scales: {
                    x: {
                        grid: {
                            display: false
                        },

                        ticks: {
                            maxTicksLimit: 9,
                            maxRotation: 35
                        }
                    },

                    y: {
                        beginAtZero: true,

                        title: {
                            display: true,
                            text: "Performance (ZFlop/s)"
                        },

                        grid: {
                            color: colors.grid
                        }
                    }
                }
            }
        });

        chartInstances.set("performanceChart", chart);
    }

    // Segment Distribution
    function createSegmentChart() {
        const canvas =
            document.getElementById("segmentChart");

        if (!canvas) return;

        const existingChart = Chart.getChart(canvas);

        if (existingChart) {
            existingChart.destroy();
        }

        const data = readChartData(canvas);

        const total = data.values.reduce(
            (sum, value) => sum + value,
            0
        );

        const chart = new Chart(canvas, {
            type: "doughnut",

            data: {
                labels: data.labels,

                datasets: [
                    {
                        data: data.values,

                        backgroundColor: data.colors,
                        borderColor: colors.white,

                        borderWidth: 3,
                        hoverOffset: 5
                    }
                ]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: false,
                resizeDelay: 100,

                cutout: "70%",

                plugins: {
                    legend: {
                        display: false
                    },

                    tooltip: {
                        callbacks: {
                            label(context) {
                                const value = context.parsed;

                                const percentage = total
                                    ? (
                                        value / total * 100
                                    ).toFixed(1)
                                    : "0.0";

                                return (
                                    `${context.label}: ${value} ` +
                                    `(${percentage}%)`
                                );
                            }
                        }
                    }
                }
            }
        });

        chartInstances.set("segmentChart", chart);
    }

    // Leading Countries
    function createCountryChart() {
        const canvas =
            document.getElementById("countryChart");

        if (!canvas) return;

        const existingChart = Chart.getChart(canvas);

        if (existingChart) {
            existingChart.destroy();
        }

        const data = readChartData(canvas);

        const chart = new Chart(canvas, {
            type: "bar",

            data: {
                labels: data.labels,

                datasets: [
                    {
                        label: "Supercomputers",
                        data: data.values,

                        backgroundColor: colors.blue,
                        hoverBackgroundColor: colors.navy,

                        borderRadius: 4,
                        maxBarThickness: 24
                    }
                ]
            },

            options: {
                indexAxis: "y",

                responsive: true,
                maintainAspectRatio: false,
                animation: false,
                resizeDelay: 100,

                plugins: {
                    legend: {
                        display: false
                    },

                    tooltip: {
                        callbacks: {
                            label(context) {
                                return (
                                    `${context.parsed.x} ` +
                                    "supercomputers"
                                );
                            }
                        }
                    }
                },

                scales: {
                    x: {
                        beginAtZero: true,

                        title: {
                            display: true,
                            text: "Number of Supercomputers"
                        },

                        ticks: {
                            precision: 0
                        },

                        grid: {
                            color: colors.grid
                        }
                    },

                    y: {
                        grid: {
                            display: false
                        },

                        ticks: {
                            autoSkip: false
                        }
                    }
                }
            }
        });

        chartInstances.set("countryChart", chart);
    }

    // Initialize dashboard charts
    function initializeDashboard() {
        destroyCharts();

        const dashboard =
            document.getElementById("dashboard-content");

        if (!dashboard || typeof Chart === "undefined") {
            return;
        }

        Chart.defaults.font.family =
            'Aptos, "Segoe UI", Arial, sans-serif';

        Chart.defaults.font.size = 13;

        Chart.defaults.color = colors.muted;

        // Wait until the browser has calculated the new layout
        pendingFrame = requestAnimationFrame(() => {
            pendingFrame = null;

            if (!dashboard.isConnected) {
                return;
            }

            createPerformanceChart();
            createSegmentChart();
            createCountryChart();
        });
    }

    // Initial page load
    document.addEventListener(
        "DOMContentLoaded",
        initializeDashboard
    );

    // Remove old charts before replacing dashboard content
    document.addEventListener("htmx:beforeSwap", event => {
        const target = event.detail.target;

        if (
            target?.id === "dashboard-content" &&
            event.detail.shouldSwap
        ) {
            destroyCharts();
        }
    });

    // Initialize charts after HTMX finishes updating the layout
    document.addEventListener("htmx:afterSettle", event => {
        const target = event.detail.target;

        if (target?.id === "dashboard-content") {
            initializeDashboard();
        }
    });

    // Restore charts during browser history navigation
    document.addEventListener(
        "htmx:historyRestore",
        initializeDashboard
    );

    // Handle dashboard request errors
    document.addEventListener("htmx:responseError", event => {
        if (event.detail.target?.id === "dashboard-content") {
            window.location.reload();
        }
    });

})();
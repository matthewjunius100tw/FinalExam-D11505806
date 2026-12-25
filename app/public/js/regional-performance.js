(function () {
    "use strict";

    const instances = new Map();

    let pendingFrame = null;

    const palette = [
        "#1769aa",
        "#159a8c",
        "#8066b2",
        "#d38a2e",
        "#cc5966",
        "#3097bd",
        "#52677e"
    ];

    function destroyCharts() {
        if (pendingFrame !== null) {
            cancelAnimationFrame(pendingFrame);
            pendingFrame = null;
        }

        instances.forEach(chart => chart.destroy());

        instances.clear();
    }

    function formatPerformance(value) {
        return Number(value).toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function compactNumber(value) {
        return new Intl.NumberFormat("en-US", {
            notation: "compact",
            maximumFractionDigits: 1
        }).format(value);
    }

    function wrapLabel(label, maximumLength = 23) {
        const words = label.split(" ");

        const lines = [];

        let line = "";

        words.forEach(word => {
            const next = line
                ? `${line} ${word}`
                : word;

            if (next.length > maximumLength && line) {
                lines.push(line);
                line = word;
            } else {
                line = next;
            }
        });

        if (line) {
            lines.push(line);
        }

        return lines;
    }

    function createComparisonChart() {
        const canvas = document.getElementById(
            "regionalComparisonChart"
        );

        if (!canvas) return;

        const previous = Chart.getChart(canvas);

        if (previous) {
            previous.destroy();
        }

        const data = JSON.parse(canvas.dataset.chart);

        const chart = new Chart(canvas, {
            type: "bar",

            data: {
                labels: data.labels,

                datasets: [
                    {
                        label: "Average Rmax",
                        data: data.values,

                        backgroundColor: "#1769aa",
                        hoverBackgroundColor: "#102a43",

                        borderRadius: 4,
                        maxBarThickness: 30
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
                                    "Average Rmax: " +
                                    formatPerformance(
                                        context.parsed.x
                                    ) +
                                    " TFlop/s"
                                );
                            },

                            afterLabel(context) {
                                return (
                                    "Supercomputers: " +
                                    data.counts[context.dataIndex]
                                );
                            }
                        }
                    }
                },

                scales: {
                    x: {
                        beginAtZero: true,

                        grid: {
                            color: "#e6ebf0"
                        },

                        ticks: {
                            callback(value) {
                                return compactNumber(value);
                            }
                        },

                        title: {
                            display: true,
                            text: "Average Rmax (TFlop/s)"
                        }
                    },

                    y: {
                        grid: {
                            display: false
                        },

                        ticks: {
                            autoSkip: false,

                            font: {
                                size: 12
                            },

                            callback(value) {
                                const label =
                                    this.getLabelForValue(value);

                                return wrapLabel(label);
                            }
                        }
                    }
                }
            }
        });

        instances.set("comparison", chart);
    }

    function createTrendChart() {
        const canvas = document.getElementById(
            "regionalTrendChart"
        );

        if (!canvas) return;

        const previous = Chart.getChart(canvas);

        if (previous) {
            previous.destroy();
        }

        const data = JSON.parse(canvas.dataset.chart);

        const datasets = data.datasets.map(item => {
            const color =
                palette[(Number(item.regionId) - 1) % palette.length];

            return {
                label: item.label,
                data: item.data,

                borderColor: color,
                backgroundColor: color,

                borderWidth: 2,

                pointRadius: 2.5,
                pointHoverRadius: 5,

                tension: 0.2,

                fill: false,
                spanGaps: false
            };
        });

        const chart = new Chart(canvas, {
            type: "line",

            data: {
                labels: data.labels,
                datasets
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
                        display: true,
                        position: "bottom",

                        labels: {
                            usePointStyle: true,

                            pointStyle: "circle",

                            boxWidth: 7,
                            boxHeight: 7,

                            padding: 12,

                            font: {
                                size: 11
                            }
                        }
                    },

                    tooltip: {
                        callbacks: {
                            label(context) {
                                return (
                                    context.dataset.label +
                                    ": " +
                                    formatPerformance(
                                        context.parsed.y
                                    ) +
                                    " TFlop/s"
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
                            maxRotation: 40
                        }
                    },

                    y: {
                        beginAtZero: true,

                        grid: {
                            color: "#e6ebf0"
                        },

                        ticks: {
                            callback(value) {
                                return compactNumber(value);
                            }
                        },

                        title: {
                            display: true,
                            text: "Average Rmax (TFlop/s)"
                        }
                    }
                }
            }
        });

        instances.set("trend", chart);
    }

    function initializeRegionalPerformance() {
        destroyCharts();

        const container = document.getElementById(
            "regional-results"
        );

        if (
            !container ||
            typeof Chart === "undefined"
        ) {
            return;
        }

        Chart.defaults.font.family =
            'Aptos, "Segoe UI", Arial, sans-serif';

        Chart.defaults.font.size = 13;
        Chart.defaults.color = "#555e68";

        pendingFrame = requestAnimationFrame(() => {
            pendingFrame = null;

            if (!container.isConnected) {
                return;
            }

            createComparisonChart();
            createTrendChart();
        });
    }

    function synchronizeFilters() {
        const form = document.getElementById(
            "regional-filter-form"
        );

        if (!form) return;

        const params = new URLSearchParams(
            window.location.search
        );

        form.elements.list_id.value =
            params.get("list_id") || "all";

        form.elements.region_id.value =
            params.get("region_id") || "all";

        form.elements.sort.value =
            params.get("sort") || "desc";
    }

    function showError() {
        const error = document.getElementById(
            "regional-error"
        );

        if (error) {
            error.classList.remove("d-none");
        }
    }

    function hideError() {
        const error = document.getElementById(
            "regional-error"
        );

        if (error) {
            error.classList.add("d-none");
        }
    }

    document.addEventListener(
        "DOMContentLoaded",
        initializeRegionalPerformance
    );

    document.addEventListener(
        "htmx:beforeSwap",
        event => {
            if (
                event.detail.target?.id === "regional-results" &&
                event.detail.shouldSwap
            ) {
                destroyCharts();
                hideError();
            }
        }
    );

    document.addEventListener(
        "htmx:afterSettle",
        event => {
            if (
                event.detail.target?.id === "regional-results"
            ) {
                initializeRegionalPerformance();
            }
        }
    );

    document.addEventListener(
        "htmx:historyRestore",
        () => {
            synchronizeFilters();
            initializeRegionalPerformance();
        }
    );

    document.addEventListener(
        "htmx:responseError",
        event => {
            if (
                event.detail.target?.id === "regional-results"
            ) {
                showError();
            }
        }
    );

    document.addEventListener(
        "htmx:sendError",
        event => {
            if (
                event.detail.target?.id === "regional-results"
            ) {
                showError();
            }
        }
    );

})();
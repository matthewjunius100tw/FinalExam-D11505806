(function () {
    "use strict";

    let chartInstance = null;
    let pendingFrame = null;

    // Remove the existing chart before HTMX updates.
    function destroyChart() {
        if (pendingFrame !== null) {
            cancelAnimationFrame(pendingFrame);
            pendingFrame = null;
        }

        if (chartInstance) {
            chartInstance.destroy();
            chartInstance = null;
        }
    }

    // Display the actual system counts beside the bars.
    const valueLabelPlugin = {
        id: "segmentValueLabels",

        afterDatasetsDraw(chart) {
            const { ctx } = chart;

            const dataset = chart.data.datasets[0];

            const metadata = chart.getDatasetMeta(0);

            if (!metadata || metadata.hidden) {
                return;
            }

            ctx.save();

            ctx.font =
                '600 13px Aptos, "Segoe UI", Arial, sans-serif';

            ctx.fillStyle = "#102a43";
            ctx.textAlign = "left";
            ctx.textBaseline = "middle";

            metadata.data.forEach((bar, index) => {
                const value = dataset.data[index];

                ctx.fillText(
                    value.toLocaleString("en-US"),
                    bar.x + 8,
                    bar.y
                );
            });

            ctx.restore();
        }
    };

    function createSegmentDistributionChart() {
        const canvas = document.getElementById(
            "segmentDistributionChart"
        );

        if (!canvas || typeof Chart === "undefined") {
            return;
        }

        const previousChart = Chart.getChart(canvas);

        if (previousChart) {
            previousChart.destroy();
        }

        const data = JSON.parse(canvas.dataset.chart);

        const maximumValue = Math.max(
            ...data.values,
            1
        );

        chartInstance = new Chart(canvas, {
            type: "bar",

            data: {
                labels: data.labels,

                datasets: [
                    {
                        label: "Supercomputers",

                        data: data.values,

                        backgroundColor: data.colors,

                        borderWidth: 0,
                        borderRadius: 5,

                        maxBarThickness: 34,

                        categoryPercentage: 0.8,
                        barPercentage: 0.8
                    }
                ]
            },

            plugins: [
                valueLabelPlugin
            ],

            options: {
                indexAxis: "y",

                responsive: true,
                maintainAspectRatio: false,
                animation: false,
                resizeDelay: 100,

                layout: {
                    padding: {
                        top: 4,
                        right: 35,
                        bottom: 4,
                        left: 0
                    }
                },

                plugins: {
                    legend: {
                        display: false
                    },

                    tooltip: {
                        callbacks: {
                            label(context) {
                                const index =
                                    context.dataIndex;

                                const value =
                                    context.parsed.x;

                                const percentage =
                                    data.percentages[index];

                                return (
                                    `${value} systems ` +
                                    `(${percentage.toFixed(1)}%)`
                                );
                            }
                        }
                    }
                },

                scales: {
                    x: {
                        beginAtZero: true,

                        suggestedMax:
                            Math.ceil(maximumValue * 1.1),

                        grid: {
                            color: "#e6ebf0"
                        },

                        border: {
                            display: false
                        },

                        ticks: {
                            precision: 0,

                            color: "#555e68",

                            font: {
                                family:
                                    'Aptos, "Segoe UI", Arial, sans-serif',

                                size: 12
                            }
                        },

                        title: {
                            display: true,

                            text: "Number of Supercomputers",

                            color: "#555e68",

                            padding: {
                                top: 12
                            },

                            font: {
                                family:
                                    'Aptos, "Segoe UI", Arial, sans-serif',

                                size: 13,
                                weight: "500"
                            }
                        }
                    },

                    y: {
                        grid: {
                            display: false
                        },

                        border: {
                            display: false
                        },

                        ticks: {
                            autoSkip: false,

                            color: "#252a30",

                            font: {
                                family:
                                    'Aptos, "Segoe UI", Arial, sans-serif',

                                size: 13,
                                weight: "500"
                            }
                        }
                    }
                }
            }
        });
    }

    function initializeSegmentDistribution() {
        destroyChart();

        const container = document.getElementById(
            "segment-results"
        );

        if (!container) {
            return;
        }

        pendingFrame = requestAnimationFrame(() => {
            pendingFrame = null;

            if (!container.isConnected) {
                return;
            }

            createSegmentDistributionChart();
        });
    }

    // Synchronize the dropdown with browser history.
    function synchronizeFilters() {
        const select = document.getElementById(
            "segmentPublication"
        );

        if (!select) {
            return;
        }

        const params = new URLSearchParams(
            window.location.search
        );

        const listId = params.get("list_id");

        if (listId) {
            select.value = listId;
        } else {
            select.selectedIndex = 0;
        }
    }

    function showError() {
        const error = document.getElementById(
            "segment-error"
        );

        if (error) {
            error.classList.remove("d-none");
        }
    }

    function hideError() {
        const error = document.getElementById(
            "segment-error"
        );

        if (error) {
            error.classList.add("d-none");
        }
    }

    // Initial page load.
    document.addEventListener(
        "DOMContentLoaded",
        initializeSegmentDistribution
    );

    // Remove the previous chart before replacing the HTML.
    document.addEventListener(
        "htmx:beforeSwap",
        event => {
            if (
                event.detail.target?.id === "segment-results" &&
                event.detail.shouldSwap
            ) {
                destroyChart();
                hideError();
            }
        }
    );

    // Recreate the chart after HTMX settles.
    document.addEventListener(
        "htmx:afterSettle",
        event => {
            if (
                event.detail.target?.id === "segment-results"
            ) {
                initializeSegmentDistribution();
            }
        }
    );

    // Restore the chart during browser navigation.
    document.addEventListener(
        "htmx:historyRestore",
        () => {
            synchronizeFilters();
            initializeSegmentDistribution();
        }
    );

    // Handle unsuccessful requests.
    document.addEventListener(
        "htmx:responseError",
        event => {
            if (
                event.detail.target?.id === "segment-results"
            ) {
                synchronizeFilters();
                showError();
            }
        }
    );

    document.addEventListener(
        "htmx:sendError",
        event => {
            if (
                event.detail.target?.id === "segment-results"
            ) {
                synchronizeFilters();
                showError();
            }
        }
    );

})();
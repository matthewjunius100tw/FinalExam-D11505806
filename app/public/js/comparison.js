(() => {

    "use strict";


    // Store active Chart.js instances
    let charts = [];

    let frame;

    const error = document.getElementById(
        "cmp-error"
    );


    // Compact number formatting for chart axes
    const compact = new Intl.NumberFormat(
        "en-US",
        {
            notation: "compact",
            maximumFractionDigits: 2
        }
    );


    // Complete number formatting for tooltips
    const full = new Intl.NumberFormat(
        "en-US"
    );


    // Automatically update comparison selections
    document.addEventListener(
        "change",
        event => {

            const element = event.target;

            if (
                !element.matches("#cmp select")
            ) {
                return;
            }


            // Reset only the corresponding System ID
            // when its publication changes
            if (
                element.name.startsWith("list")
            ) {

                const id = element
                    .closest("fieldset")
                    .querySelector(
                        "select[name^=id]"
                    );

                id.value = "";

                id.disabled = true;
            }

            error.hidden = true;

            element.form.requestSubmit();
        }
    );


    // Destroy existing chart instances
    function clearCharts() {

        cancelAnimationFrame(frame);

        charts.forEach(
            chart => chart.destroy()
        );

        charts = [];
    }


    // Initialize comparison charts
    function draw() {

        clearCharts();


        // Wait for the updated browser layout
        frame = requestAnimationFrame(() => {

            const box = document.querySelector(
                "#cmp [data-comparison]"
            );

            if (
                !box ||
                !window.Chart
            ) {
                return;
            }


            const rows = JSON.parse(
                box.dataset.comparison
            );


            // Prepare multiline chart labels
            const labels = rows.map(row => {

                const [
                    letter,
                    id,
                    date
                ] = row.label.split(" · ");

                return [

                    "System " + letter,

                    id,

                    date.slice(0, 3) +
                    " " +
                    date.slice(-4)
                ];
            });


            // Reusable bar chart configuration
            function bar(id, fields) {

                const canvas =
                    document.getElementById(id);

                if (!canvas) {
                    return;
                }

                const chart = new Chart(
                    canvas,
                    {

                        type: "bar",

                        data: {

                            labels,

                            datasets: fields.map(
                                ([key, label, color]) => ({

                                    label,

                                    backgroundColor:
                                        color,

                                    borderRadius: 4,

                                    maxBarThickness: 52,

                                    data: rows.map(
                                        row => row[key]
                                    )

                                })
                            )
                        },


                        options: {

                            responsive: true,

                            maintainAspectRatio: false,

                            animation: false,


                            // Display related datasets together
                            interaction: {

                                mode: "index",

                                intersect: false
                            },


                            // Chart axes
                            scales: {

                                x: {

                                    grid: {

                                        display: false
                                    },

                                    ticks: {

                                        autoSkip: false,

                                        maxRotation: 0,

                                        font: {

                                            size: 11
                                        }
                                    }
                                },


                                y: {

                                    beginAtZero: true,

                                    grace: "5%",

                                    ticks: {

                                        maxTicksLimit: 7,

                                        callback(value) {

                                            return compact.format(
                                                value
                                            );
                                        }
                                    }
                                }
                            },


                            plugins: {

                                // Chart legend
                                legend: {

                                    position: "bottom",

                                    labels: {

                                        usePointStyle: true,

                                        padding: 16
                                    }
                                },


                                // Chart tooltips
                                tooltip: {

                                    callbacks: {

                                        title(items) {

                                            return rows[
                                                items[0].dataIndex
                                            ].label;
                                        },


                                        label(item) {

                                            return (

                                                item.dataset.label +

                                                ": " +

                                                full.format(
                                                    item.parsed.y
                                                )
                                            );
                                        }
                                    }
                                }
                            }
                        }
                    }
                );

                charts.push(chart);
            }


            // Performance comparison chart
            bar(

                "cmp-speed",

                [
                    [
                        "max",
                        "Rmax",
                        "#1769aa"
                    ],

                    [
                        "peak",
                        "Rpeak",
                        "#159989"
                    ]
                ]
            );


            // Processing cores comparison chart
            bar(

                "cmp-cores",

                [
                    [
                        "cores",
                        "Cores",
                        "#1769aa"
                    ]
                ]
            );

        });
    }


    // Destroy charts before HTMX removes
    // the existing comparison page
    document.addEventListener(
        "htmx:beforeCleanupElement",
        event => {

            if (
                event.detail.elt.id === "cmp"
            ) {

                clearCharts();
            }
        }
    );


    // Render charts after HTMX completes
    // all DOM updates
    document.addEventListener(
        "htmx:afterSettle",
        draw
    );


    // Restore charts during browser navigation
    document.addEventListener(
        "htmx:historyRestore",
        draw
    );


    // Handle request errors
    for (const type of [

        "htmx:responseError",

        "htmx:sendError",

        "htmx:timeout"

    ]) {

        document.addEventListener(
            type,
            () => {

                error.hidden = false;
            }
        );
    }


    // Initialize charts during direct page access
    draw();

})();
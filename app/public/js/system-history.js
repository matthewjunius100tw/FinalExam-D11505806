(() => {

    // Retrieve an element by ID.
    function getElement(id) {
        return document.getElementById(id);
    }

    // Store active chart instances.
    const activeCharts = new Set();

    let chartObserver = null;
    let animationFrame = null;

    // Initialize the searchable System ID dropdown.
    function initializeSystemSearch() {

        const input = getElement(
            "history-id"
        );

        const dropdown = getElement(
            "history-options"
        );

        const toggle = getElement(
            "history-dropdown-toggle"
        );

        const source = getElement(
            "history-systems"
        );

        const results = getElement(
            "history-results"
        );

        const hint = getElement(
            "history-hint"
        );

        const error = getElement(
            "history-error"
        );

        const form = getElement(
            "history-filter-form"
        );

        if (
            !input ||
            !dropdown ||
            !toggle ||
            !source ||
            !results ||
            !hint ||
            !form
        ) {
            return;
        }

        // Prevent repeated event registration.
        if (input.historyBound) {
            return;
        }

        input.historyBound = true;

        // Retrieve all available System IDs.
        const systemIds = Array.from(
            source.options,
            option => option.value
        );

        let activeIndex = -1;

        let lastQuery = null;

        // Close dropdown.
        function closeDropdown() {
            dropdown.hidden = true;

            input.setAttribute(
                "aria-expanded",
                "false"
            );

            toggle.setAttribute(
                "aria-expanded",
                "false"
            );

            input.removeAttribute(
                "aria-activedescendant"
            );

            dropdown.children[activeIndex]
                ?.setAttribute(
                    "aria-selected",
                    "false"
                );

            activeIndex = -1;
        }

        // Open dropdown.
        function openDropdown() {
            dropdown.hidden = false;

            input.setAttribute(
                "aria-expanded",
                "true"
            );

            toggle.setAttribute(
                "aria-expanded",
                "true"
            );
        }

        // Create a System ID suggestion.
        function createOption(systemId) {
            const option =
                document.createElement("div");

            option.className =
                "history-option";

            option.id =
                "history-option-" + systemId;

            option.dataset.systemId =
                systemId;

            option.setAttribute(
                "role",
                "option"
            );

            option.setAttribute(
                "aria-selected",
                "false"
            );

            const content =
                document.createElement("div");

            content.className =
                "history-option-content";

            const icon =
                document.createElement("i");

            icon.className =
                "bi bi-pc-display";

            icon.setAttribute(
                "aria-hidden",
                "true"
            );

            const label =
                document.createElement("span");

            label.className =
                "history-option-id";

            label.textContent =
                systemId;

            const arrow =
                document.createElement("i");

            arrow.className =
                "bi bi-chevron-right history-option-arrow";

            arrow.setAttribute(
                "aria-hidden",
                "true"
            );

            content.append(
                icon,
                label
            );

            option.append(
                content,
                arrow
            );

            return option;
        }

        // Display all matching System IDs.
        function showSuggestions(showAll = false) {
            closeDropdown();

            const inputValue =
                input.value.trim();

            const query =
                showAll || inputValue.length === 6
                    ? ""
                    : inputValue;

            // Rebuild only when the search changes.
            if (lastQuery !== query) {

                lastQuery = query;

                const fragment =
                    document.createDocumentFragment();

                // No maximum suggestion limit.
                for (const systemId of systemIds) {

                    if (!systemId.startsWith(query)) {
                        continue;
                    }

                    fragment.appendChild(
                        createOption(systemId)
                    );
                }

                // Handle unavailable System IDs.
                if (!fragment.childElementCount) {

                    const empty =
                        document.createElement("div");

                    empty.className =
                        "history-option-empty";

                    empty.textContent =
                        "No matching System IDs";

                    fragment.appendChild(empty);
                }

                dropdown.replaceChildren(
                    fragment
                );
            }

            dropdown.scrollTop = 0;

            openDropdown();
        }

        // Submit the selected System ID.
        function submitSearch() {
            closeDropdown();

            hint.hidden = true;

            results.hidden = false;

            if (error) {
                error.hidden = true;
            }

            form.requestSubmit();
        }

        // Select a System ID.
        function selectOption(option) {
            if (!option) {
                return;
            }

            input.value =
                option.dataset.systemId;

            input.focus();

            submitSearch();
        }

        // Highlight selected dropdown option.
        function highlightOption(index) {

            dropdown.children[activeIndex]
                ?.setAttribute(
                    "aria-selected",
                    "false"
                );

            activeIndex = index;

            const selected =
                dropdown.children[activeIndex];

            if (
                !selected ||
                !selected.dataset.systemId
            ) {
                return;
            }

            selected.setAttribute(
                "aria-selected",
                "true"
            );

            input.setAttribute(
                "aria-activedescendant",
                selected.id
            );

            selected.scrollIntoView({
                block: "nearest"
            });
        }

        // Show suggestions when focusing the input.
        input.addEventListener(
            "focus",
            () => {
                showSuggestions();
            }
        );

        // Show suggestions when clicking the input.
        input.addEventListener(
            "click",
            () => {
                showSuggestions();
            }
        );

        // Handle manual typing.
        input.addEventListener(
            "input",
            () => {

                const query =
                    input.value.trim();

                if (error) {
                    error.hidden = true;
                }

                // Restore the initial state.
                if (!query) {
                    submitSearch();

                    return;
                }

                // Automatically search complete System IDs.
                if (query.length === 6) {
                    submitSearch();

                    return;
                }

                // Display partial matches.
                results.hidden = true;

                hint.hidden = false;

                showSuggestions();
            }
        );

        // Prevent input blur when clicking the toggle.
        toggle.addEventListener(
            "mousedown",
            event => {
                event.preventDefault();
            }
        );

        // Dropdown arrow interaction.
        toggle.addEventListener(
            "click",
            () => {

                const shouldOpen =
                    dropdown.hidden;

                input.focus();

                if (shouldOpen) {
                    showSuggestions(true);
                } else {
                    closeDropdown();
                }
            }
        );

        // Keep focus during dropdown selection.
        dropdown.addEventListener(
            "mousedown",
            event => {
                event.preventDefault();
            }
        );

        // Handle mouse selection.
        dropdown.addEventListener(
            "click",
            event => {

                const option =
                    event.target.closest(
                        ".history-option"
                    );

                if (option) {
                    selectOption(option);
                }
            }
        );

        // Keyboard navigation.
        input.addEventListener(
            "keydown",
            event => {

                if (
                    event.key === "Escape" ||
                    event.key === "Tab"
                ) {
                    closeDropdown();

                    return;
                }

                // Select or submit using Enter.
                if (event.key === "Enter") {

                    event.preventDefault();

                    if (
                        !dropdown.hidden &&
                        activeIndex >= 0
                    ) {
                        selectOption(
                            dropdown.children[activeIndex]
                        );
                    } else {
                        submitSearch();
                    }

                    return;
                }

                const navigationKeys = [
                    "ArrowDown",
                    "ArrowUp",
                    "Home",
                    "End"
                ];

                if (
                    !navigationKeys.includes(
                        event.key
                    )
                ) {
                    return;
                }

                if (
                    dropdown.hidden &&
                    (
                        event.key === "Home" ||
                        event.key === "End"
                    )
                ) {
                    return;
                }

                if (dropdown.hidden) {
                    showSuggestions();
                }

                if (
                    !dropdown.firstElementChild
                        ?.dataset.systemId
                ) {
                    return;
                }

                event.preventDefault();

                const totalOptions =
                    dropdown.children.length;

                let nextIndex =
                    activeIndex;

                // Navigate downward.
                if (event.key === "ArrowDown") {
                    nextIndex =
                        (activeIndex + 1) %
                        totalOptions;
                }

                // Navigate upward.
                if (event.key === "ArrowUp") {
                    nextIndex =
                        activeIndex <= 0
                            ? totalOptions - 1
                            : activeIndex - 1;
                }

                // Navigate to the first System ID.
                if (event.key === "Home") {
                    nextIndex = 0;
                }

                // Navigate to the last System ID.
                if (event.key === "End") {
                    nextIndex =
                        totalOptions - 1;
                }

                highlightOption(
                    nextIndex
                );
            }
        );

        // Close dropdown when leaving the field.
        input.addEventListener(
            "blur",
            closeDropdown
        );

        // Restore the results area before submission.
        form.addEventListener(
            "submit",
            () => {
                closeDropdown();

                hint.hidden = true;

                results.hidden = false;

                if (error) {
                    error.hidden = true;
                }
            }
        );

        closeDropdown();
    }

    // Destroy existing Chart.js instances.
    function clearHistoryCharts() {

        if (animationFrame !== null) {
            cancelAnimationFrame(
                animationFrame
            );

            animationFrame = null;
        }

        if (chartObserver) {
            chartObserver.disconnect();

            chartObserver = null;
        }

        activeCharts.forEach(chart => {
            chart.destroy();
        });

        activeCharts.clear();
    }

    // Generate a historical chart dataset.
    function createDataset(
        label,
        values,
        color
    ) {
        return {
            label,

            data: values,

            borderColor: color,

            backgroundColor: color,

            pointBackgroundColor: color,

            pointBorderColor: "#ffffff",

            pointBorderWidth: 1.5,

            pointRadius: 4,

            pointHoverRadius: 6,

            pointHoverBorderWidth: 2,

            borderWidth: 2.5,

            fill: false,

            spanGaps: false,

            tension: 0,

            // Allow points to extend beyond the plot boundary.
            clip: 10
        };
    }

    // Generate an individual line chart.
    function createChart(
        canvas,
        labels,
        datasets,
        yAxis
    ) {

        if (!canvas) {
            return;
        }

        const existingChart =
            Chart.getChart(canvas);

        if (existingChart) {
            existingChart.destroy();

            activeCharts.delete(
                existingChart
            );
        }

        const chart = new Chart(
            canvas,
            {
                type: "line",

                data: {
                    labels,

                    datasets
                },

                options: {
                    responsive: true,

                    maintainAspectRatio: false,

                    animation: false,

                    // Additional space around chart boundaries.
                    layout: {
                        padding: {
                            top: 12,

                            right: 12,

                            bottom: 4,

                            left: 6
                        }
                    },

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

                                padding: 18,

                                color: "#555e68",

                                font: {
                                    size: 12
                                }
                            }
                        },

                        tooltip: {
                            backgroundColor: "#102a43",

                            titleColor: "#ffffff",

                            bodyColor: "#ffffff",

                            padding: 12,

                            cornerRadius: 7,

                            displayColors: true,

                            callbacks: {
                                label(context) {

                                    const value =
                                        context.parsed.y;

                                    if (value == null) {
                                        return "";
                                    }

                                    if (
                                        context.dataset.label ===
                                        "Rank"
                                    ) {
                                        return (
                                            "Rank: #" +
                                            value
                                        );
                                    }

                                    return (
                                        context.dataset.label +
                                        ": " +
                                        Number(value)
                                            .toLocaleString(
                                                "en-US"
                                            ) +
                                        " TFlop/s"
                                    );
                                }
                            }
                        }
                    },

                    scales: {
                        x: {
                            // Prevent first and last dots
                            // from touching the chart borders.
                            offset: true,

                            grid: {
                                display: false
                            },

                            border: {
                                color: "#dce5ed"
                            },

                            ticks: {
                                color: "#6c7885",

                                maxTicksLimit: 7,

                                maxRotation: 45,

                                minRotation: 0,

                                font: {
                                    size: 11
                                }
                            }
                        },

                        y: {
                            grid: {
                                color: "#e9eef3"
                            },

                            border: {
                                display: false
                            },

                            ...yAxis
                        }
                    }
                }
            }
        );

        activeCharts.add(chart);

        return chart;
    }

    // Initialize historical charts after layout is ready.
    function initializeHistoryCharts() {

        clearHistoryCharts();

        const container = getElement(
            "history-charts"
        );

        const rankingCanvas = getElement(
            "history-rank"
        );

        const performanceCanvas = getElement(
            "history-speed"
        );

        if (
            !container ||
            !rankingCanvas ||
            !performanceCanvas ||
            !window.Chart
        ) {
            return;
        }

        let data;

        try {
            data = JSON.parse(
                container.dataset.series
            );
        } catch (error) {
            console.error(
                "Unable to parse historical chart data:",
                error
            );

            return;
        }

        // Draw charts only after both containers
        // have measurable dimensions.
        function drawCharts() {

            if (!container.isConnected) {
                return;
            }

            if (activeCharts.size > 0) {
                return;
            }

            const rankingParent =
                rankingCanvas.parentElement;

            const performanceParent =
                performanceCanvas.parentElement;

            if (
                !rankingParent ||
                !performanceParent
            ) {
                return;
            }

            if (
                rankingParent.clientWidth === 0 ||
                rankingParent.clientHeight === 0 ||
                performanceParent.clientWidth === 0 ||
                performanceParent.clientHeight === 0
            ) {
                return;
            }

            if (chartObserver) {
                chartObserver.disconnect();

                chartObserver = null;
            }

            // Ranking History.
            createChart(
                rankingCanvas,

                data.labels,

                [
                    createDataset(
                        "Rank",
                        data.ranks,
                        "#1769aa"
                    )
                ],

                {
                    // Rank 1 is the highest achievement.
                    reverse: true,

                    min: 1,

                    suggestedMax: 5,

                    // Keep ranking points away
                    // from the top and bottom borders.
                    offset: true,

                    title: {
                        display: true,

                        text: "Rank",

                        color: "#555e68",

                        font: {
                            size: 12
                        }
                    },

                    ticks: {
                        precision: 0,

                        color: "#6c7885",

                        font: {
                            size: 11
                        }
                    }
                }
            );

            // Performance History.
            createChart(
                performanceCanvas,

                data.labels,

                [
                    createDataset(
                        "Rmax",
                        data.measured,
                        "#1769aa"
                    ),

                    createDataset(
                        "Rpeak",
                        data.peak,
                        "#159A8C"
                    )
                ],

                {
                    beginAtZero: true,

                    title: {
                        display: true,

                        text: "Performance (TFlop/s)",

                        color: "#555e68",

                        font: {
                            size: 12
                        }
                    },

                    ticks: {
                        color: "#6c7885",

                        font: {
                            size: 11
                        },

                        callback(value) {
                            return Number(value)
                                .toLocaleString(
                                    "en-US",
                                    {
                                        notation: "compact"
                                    }
                                );
                        }
                    }
                }
            );
        }

        // Observe chart containers until visible.
        chartObserver = new ResizeObserver(
            drawCharts
        );

        chartObserver.observe(
            rankingCanvas.parentElement
        );

        chartObserver.observe(
            performanceCanvas.parentElement
        );

        // Wait for the browser's next rendering frame.
        animationFrame =
            requestAnimationFrame(
                drawCharts
            );
    }

    // Initialize complete System History functionality.
    function initializeHistoryPage() {

        initializeSystemSearch();

        initializeHistoryCharts();
    }

    // Clear existing charts before HTMX replacement.
    document.addEventListener(
        "htmx:beforeSwap",
        event => {

            if (
                event.detail.target?.id ===
                "history-results" &&
                event.detail.shouldSwap
            ) {
                clearHistoryCharts();
            }
        }
    );

    // Initialize charts after HTMX settles.
    document.addEventListener(
        "htmx:afterSettle",
        event => {

            if (
                event.detail.target?.id ===
                "history-results"
            ) {
                initializeHistoryCharts();
            }
        }
    );

    // Handle failed server responses.
    document.addEventListener(
        "htmx:responseError",
        event => {

            if (
                event.detail.target?.id !==
                "history-results"
            ) {
                return;
            }

            const error = getElement(
                "history-error"
            );

            if (error) {
                error.hidden = false;
            }
        }
    );

    // Handle connection failures.
    document.addEventListener(
        "htmx:sendError",
        event => {

            if (
                event.detail.target?.id !==
                "history-results"
            ) {
                return;
            }

            const error = getElement(
                "history-error"
            );

            if (error) {
                error.hidden = false;
            }
        }
    );

    // Restore charts during HTMX navigation.
    document.addEventListener(
        "htmx:historyRestore",
        initializeHistoryPage
    );

    // Restore charts when using browser navigation.
    window.addEventListener(
        "pageshow",
        event => {

            if (event.persisted) {
                initializeHistoryPage();
            }
        }
    );

    // Initial page rendering.
    initializeHistoryPage();

})();
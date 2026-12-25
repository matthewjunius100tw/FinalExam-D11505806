(function () {
    "use strict";

    let searchTimer = null;

    function getForm() {
        return document.getElementById(
            "site-filter-form"
        );
    }

    function cancelSearchTimer() {
        if (searchTimer !== null) {
            clearTimeout(searchTimer);
            searchTimer = null;
        }
    }

    // Enable dependent filters after country selection.
    function updateFilterState() {
        const form = getForm();

        if (!form) return;

        const hasCountry =
            form.elements.country_id.value !== "";

        form.elements.search.disabled = !hasCountry;
        form.elements.limit.disabled = !hasCountry;

        const searchButton =
            document.getElementById("siteSearchButton");

        if (searchButton) {
            searchButton.disabled = !hasCountry;
        }

        if (!hasCountry) {
            form.elements.search.value = "";
            form.elements.limit.value = "25";
        }
    }

    function submitFilters() {
        const form = getForm();

        if (!form) return;

        cancelSearchTimer();

        form.requestSubmit();
    }

    // Restore the blank initial state.
    function resetFilters() {
        const form = getForm();

        if (!form) return;

        cancelSearchTimer();

        form.elements.country_id.value = "";
        form.elements.search.value = "";
        form.elements.limit.value = "25";

        updateFilterState();

        hideError();
    }

    // Synchronize filters with the current URL.
    function synchronizeFilters() {
        const form = getForm();

        if (!form) return;

        const params = new URLSearchParams(
            window.location.search
        );

        form.elements.country_id.value =
            params.get("country_id") || "";

        form.elements.search.value =
            params.get("search") || "";

        form.elements.limit.value =
            params.get("limit") || "25";

        updateFilterState();
    }

    function showError() {
        const error = document.getElementById(
            "site-error"
        );

        if (error) {
            error.classList.remove("d-none");
        }
    }

    function hideError() {
        const error = document.getElementById(
            "site-error"
        );

        if (error) {
            error.classList.add("d-none");
        }
    }

    // Initialize filter availability.
    document.addEventListener(
        "DOMContentLoaded",
        synchronizeFilters
    );

    // Handle country selection and page-size changes.
    document.addEventListener("change", event => {
        const form = getForm();

        if (!form) return;

        if (event.target.id === "siteCountry") {
            cancelSearchTimer();

            form.elements.search.value = "";

            updateFilterState();

            submitFilters();

            return;
        }

        if (
            event.target.id === "siteLimit" &&
            form.elements.country_id.value
        ) {
            submitFilters();
        }
    });

    // Automatic site search.
    document.addEventListener("input", event => {
        const form = getForm();

        if (!form) return;

        if (event.target.id !== "siteSearch") {
            return;
        }

        if (
            event.isComposing ||
            !form.elements.country_id.value
        ) {
            return;
        }

        cancelSearchTimer();

        searchTimer = setTimeout(() => {
            submitFilters();
        }, 400);
    });

    // Prevent duplicate search submissions.
    document.addEventListener("submit", event => {
        if (event.target.id === "site-filter-form") {
            cancelSearchTimer();
        }
    });

    // Handle reset and pagination.
    document.addEventListener("click", event => {
        if (event.target.closest("#siteResetButton")) {
            resetFilters();
            return;
        }

        if (event.target.closest(".site-pagination a")) {
            cancelSearchTimer();
        }
    });

    // Hide previous errors after successful requests.
    document.addEventListener(
        "htmx:afterSwap",
        event => {
            if (event.detail.target?.id === "site-results") {
                hideError();
                updateFilterState();
            }
        }
    );

    // Synchronize completed HTMX navigation.
    document.addEventListener(
        "htmx:afterSettle",
        event => {
            if (
                event.detail.target?.id === "site-results" &&
                document.activeElement?.id !== "siteSearch"
            ) {
                synchronizeFilters();
            }
        }
    );

    // Restore previous filters during browser navigation.
    document.addEventListener(
        "htmx:historyRestore",
        () => {
            cancelSearchTimer();
            synchronizeFilters();
            hideError();
        }
    );

    // Handle unsuccessful requests.
    document.addEventListener(
        "htmx:responseError",
        event => {
            if (event.detail.target?.id === "site-results") {
                synchronizeFilters();
                showError();
            }
        }
    );

    document.addEventListener(
        "htmx:sendError",
        event => {
            if (event.detail.target?.id === "site-results") {
                synchronizeFilters();
                showError();
            }
        }
    );

})();
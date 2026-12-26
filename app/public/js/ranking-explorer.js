(() => {

    // Store the pending search timer.
    let searchTimer = null;

    // Search delay in milliseconds.
    const SEARCH_DELAY = 300;

    // Cancel a previously scheduled search.
    function cancelPendingSearch() {

        if (searchTimer !== null) {
            clearTimeout(searchTimer);

            searchTimer = null;
        }
    }

    // Submit the Ranking Explorer filters.
    function submitRankingForm(form) {

        if (
            !form ||
            !form.isConnected
        ) {
            return;
        }

        cancelPendingSearch();

        form.requestSubmit();
    }

    // Handle minimum and maximum rank inputs.
    document.addEventListener(
        "input",
        event => {

            if (
                !event.target.matches(
                    "#ranking-filter-form input"
                )
            ) {
                return;
            }

            const form =
                event.target.form;

            if (!form) {
                return;
            }

            cancelPendingSearch();

            // Wait until the user finishes typing.
            searchTimer = setTimeout(
                () => {

                    submitRankingForm(form);

                },
                SEARCH_DELAY
            );
        }
    );

    // Handle publication and rows-per-page selections.
    document.addEventListener(
        "change",
        event => {

            if (
                !event.target.matches(
                    "#ranking-filter-form select"
                )
            ) {
                return;
            }

            const form =
                event.target.form;

            // Dropdown changes are applied immediately.
            submitRankingForm(form);
        }
    );

    // Cancel pending searches during direct submission.
    document.addEventListener(
        "submit",
        event => {

            if (
                event.target.id !==
                "ranking-filter-form"
            ) {
                return;
            }

            cancelPendingSearch();
        },
        true
    );

    // Cancel scheduled searches when leaving the page.
    window.addEventListener(
        "pagehide",
        cancelPendingSearch
    );

    // Identify Ranking Explorer HTMX requests.
    function isRankingRequest(event) {

        return (
            event.detail?.target?.id ===
            "ranking-results"
        );
    }

    // Manage the error notification.
    function setRankingError(
        event,
        visible
    ) {

        if (!isRankingRequest(event)) {
            return;
        }

        const error =
            document.getElementById(
                "ranking-error"
            );

        if (!error) {
            return;
        }

        error.hidden = !visible;
    }

    // Hide previous errors before a new request.
    document.addEventListener(
        "htmx:beforeRequest",
        event => {

            setRankingError(
                event,
                false
            );
        }
    );

    // Handle server response errors.
    document.addEventListener(
        "htmx:responseError",
        event => {

            setRankingError(
                event,
                true
            );
        }
    );

    // Handle connection failures.
    document.addEventListener(
        "htmx:sendError",
        event => {

            setRankingError(
                event,
                true
            );
        }
    );

    // Handle request timeouts.
    document.addEventListener(
        "htmx:timeout",
        event => {

            setRankingError(
                event,
                true
            );
        }
    );

})();
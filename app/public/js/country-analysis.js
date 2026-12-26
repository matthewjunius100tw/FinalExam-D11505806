(() => {

    // Automatically submit the Country Analysis form
    // when either dropdown changes.
    document.addEventListener(
        "change",
        event => {

            if (
                !event.target.matches(
                    "#country-analysis-form select"
                )
            ) {
                return;
            }

            const form =
                event.target.form;

            if (!form) {
                return;
            }

            form.requestSubmit();
        }
    );

    // Identify Country Analysis HTMX requests.
    function isCountryAnalysisRequest(event) {

        const targetId =
            event.detail?.target?.id;

        return (
            targetId === "country-results" ||
            targetId === "country-analysis-page"
        );
    }

    // Manage the error notification.
    function setCountryError(
        event,
        visible
    ) {

        if (
            !isCountryAnalysisRequest(event)
        ) {
            return;
        }

        const error =
            document.getElementById(
                "country-error"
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

            setCountryError(
                event,
                false
            );
        }
    );

    // Handle server response errors.
    document.addEventListener(
        "htmx:responseError",
        event => {

            setCountryError(
                event,
                true
            );
        }
    );

    // Handle connection failures.
    document.addEventListener(
        "htmx:sendError",
        event => {

            setCountryError(
                event,
                true
            );
        }
    );

    // Handle request timeouts.
    document.addEventListener(
        "htmx:timeout",
        event => {

            setCountryError(
                event,
                true
            );
        }
    );

})();
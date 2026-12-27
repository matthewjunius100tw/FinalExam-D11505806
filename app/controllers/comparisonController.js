const model = require(
    "../models/comparisonModel"
);


// Number formatting
const fmt = new Intl.NumberFormat(
    "en-US",
    {
        maximumFractionDigits: 1
    }
);


// Metrics used for relative comparison
const metrics = [
    ["Cores", "total_cores"],
    ["Rmax (TFlop/s)", "rmax"],
    ["Rpeak (TFlop/s)", "rpeak"]
];


// Calculate relative percentage difference
function difference(value, base) {

    if (!base) {
        return "Unavailable";
    }

    const pct =
        (value - base) / base * 100;

    return (
        (pct > 0 ? "+" : "") +
        pct.toFixed(2) +
        "%"
    );
}


// Display the comparison page
module.exports = async function compare(
    req,
    res
) {

    // Retrieve available ranking publications
    const lists = (
        await model.getRankingLists()
    ).map(p => ({

        id: String(p.list_id),

        label: (
            p.publication_month === 6
                ? "June "
                : "November "
        ) + p.publication_year

    }));


    // Prepare three independent comparison slots
    const slots = [
        "A",
        "B",
        "C"
    ].map(key => ({

        key,

        list:
            req.query["list" + key] ?? "",

        id:
            req.query["id" + key] ?? ""

    }));


    // Invalid request response
    const invalid = () =>
        res.status(400).send(
            "Invalid or duplicate comparison selection."
        );


    // Validate publication and System ID inputs
    for (const s of slots) {

        if (
            typeof s.list !== "string" ||
            typeof s.id !== "string"
        ) {
            return invalid();
        }

        const pub = lists.find(
            p => p.id === s.list
        );

        if (
            (!pub && (s.list || s.id)) ||
            (
                s.id &&
                !/^\d{6}$/.test(s.id)
            )
        ) {
            return invalid();
        }

        s.label = pub?.label;

        s.lists = lists.map(p => ({

            ...p,

            selected:
                p.id === s.list

        }));
    }


    // Determine selected comparison records
    const chosen = slots.filter(
        s => s.id
    );


    // Retrieve unique requested publications
    const ids = [
        ...new Set(
            slots
                .filter(s => s.list)
                .map(s => Number(s.list))
        )
    ];


    // Retrieve ranking records
    const rows = await model.getSystems(
        ids
    );


    // Prepare available systems for each slot
    for (const s of slots) {

        const available = rows.filter(
            r =>

                String(r.list_id) === s.list &&

                !chosen.some(o =>

                    o !== s &&

                    o.list === s.list &&

                    o.id === String(
                        r.system_id
                    )
                )
        );


        // Generate searchable dropdown options
        s.options = available.map(r => ({

            id: r.system_id,

            selected:
                String(r.system_id) === s.id,

            text:
                r.system_id +
                " · #" +
                r.rank_position +
                " · " +
                r.manufacturer_name

        }));


        // Skip incomplete selections
        if (!s.id) {
            continue;
        }


        // Retrieve the exact publication-system record
        s.row = available.find(
            r => String(r.system_id) === s.id
        );


        // Reject unavailable or duplicate records
        if (!s.row) {
            return invalid();
        }
    }


    // Select the requested reference or the
    // first available comparison record
    const ref = chosen.find(
        s => s.key === req.query.ref
    ) || chosen[0];


    // Calculate Rmax/Rpeak efficiency
    for (const s of chosen) {

        s.reference = s === ref;

        const r = s.row;

        s.ratio = Number(r.rpeak)
            ? (
                100 *
                Number(r.rmax) /
                Number(r.rpeak)
            ).toFixed(2) + "%"
            : "—";


        // Preserve and identify source-data anomalies
        s.flag =
            Number(r.rmax) >
            Number(r.rpeak);
    }


    // Prepare relative comparison metrics
    const measures = metrics.map(
        ([label, field]) => ({

            label,

            cells: chosen.map(s => ({

                value: fmt.format(
                    s.row[field]
                ),

                delta: s.reference

                    ? "Reference"

                    : difference(
                        Number(s.row[field]),
                        Number(ref.row[field])
                    )

            }))

        })
    );


    // Prepare Chart.js data
    const charts = JSON.stringify(

        chosen.map(s => ({

            label:
                s.key +
                " · " +
                s.id +
                " · " +
                s.label,

            max:
                Number(s.row.rmax),

            peak:
                Number(s.row.rpeak),

            cores:
                Number(s.row.total_cores)

        }))

    );


    // Render comparison page
    res.render(
        "comparison",
        {
            title: "Supercomputer Comparison",

            activeCompare: true,

            slots,

            chosen,

            ready:
                chosen.length >= 2,

            measures,

            charts
        }
    );
};
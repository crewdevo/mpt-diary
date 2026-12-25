module.exports = [
"[project]/src/instrumentation.ts [instrumentation] (ecmascript)", ((__turbopack_context__) => {
"use strict";

// Серверное автообновление: сразу после запуска и далее каждые 30 минут,
// даже если приложение никто не открывал.
__turbopack_context__.s([
    "register",
    ()=>register
]);
async function register() {
    if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
    ;
    const { getSchedule, REFRESH_INTERVAL } = await __turbopack_context__.A("[project]/src/lib/schedule.ts [instrumentation] (ecmascript, async loader)");
    const run = ()=>getSchedule(true).catch((error)=>console.error("auto refresh failed", error));
    setTimeout(run, 1000);
    setInterval(run, REFRESH_INTERVAL);
}
}),
];

//# sourceMappingURL=src_instrumentation_ts_07j_8w1ivtswj._.js.map
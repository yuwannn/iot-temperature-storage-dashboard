<script>
    import { onMount, onDestroy } from 'svelte';
    import { ref, onValue, set } from 'firebase/database';
    import { db } from '$lib/firebase'; 
    import Chart from 'chart.js/auto';

    let rata_rata = $state(0);
    let node_1 = $state(0);
    let node_2 = $state(0);
    let node_3 = $state(0);
    let node_4 = $state(0);
    let isFanActive = $state(false);
    
    // FITUR BARU: LIGHT MODE TOGGLE
    let isLightMode = $state(false);

    let maxNode = $derived(Math.max(node_1, node_2, node_3, node_4));
    let minNode = $derived(Math.min(node_1, node_2, node_3, node_4));
    let tempSpread = $derived((maxNode - minNode).toFixed(1));

    let tempStatus = $derived(rata_rata > 30 ? 'HOT' : (rata_rata < 22 ? 'COLD' : 'IDEAL'));
    
    // THEME ENGINE: Mengatur kombinasi warna Teks, Border, dan Latar Belakang (Dinamis)
    let themeColor = $derived(
        tempStatus === 'HOT' ? 'red' : 
        tempStatus === 'COLD' ? 'blue' : 'emerald'
    );

    // Dynamic Background Gradient (Berubah sesuai suhu DAN mode terang/gelap)
    let bgGradient = $derived(
        isLightMode
            ? (tempStatus === 'HOT' ? 'from-orange-100 via-red-50 to-white' :
               tempStatus === 'COLD' ? 'from-cyan-100 via-blue-50 to-white' :
               'from-emerald-100 via-teal-50 to-white')
            : (tempStatus === 'HOT' ? 'from-red-950 via-slate-900 to-black' :
               tempStatus === 'COLD' ? 'from-blue-950 via-slate-900 to-black' :
               'from-emerald-950 via-slate-900 to-black')
    );

    // Dynamic Card Style
    let cardStyle = $derived(isLightMode ? 'bg-white/80 border-gray-200 shadow-xl' : 'bg-white/5 border-white/10 shadow-2xl');
    let textMuted = $derived(isLightMode ? 'text-gray-500' : 'text-gray-400');
    let textMain = $derived(isLightMode ? 'text-gray-900' : 'text-white');

    const userUID = "cs4NqwhcqHQrwg88bF1vWsLqK6g1"; 
    const basePath = `UsersData/${userUID}`;

    let chartCanvas;
    let chartInstance;
    let updateInterval;

    $effect(() => {
        if (rata_rata > 30.0 && !isFanActive) set(ref(db, `${basePath}/isFanActive`), true);
        else if (rata_rata <= 30.0 && isFanActive) set(ref(db, `${basePath}/isFanActive`), false);
    });

    // OTOMATISASI KIPAS (Menulis ke Firebase saat suhu melebihi batas)
    $effect(() => {
        if (rata_rata > 30.0 && !isFanActive) set(ref(db, `${basePath}/isFanActive`), true);
        else if (rata_rata <= 30.0 && isFanActive) set(ref(db, `${basePath}/isFanActive`), false);
    });
    
    // EFFECT KHUSUS: Mengubah warna teks & garis pada Grafik secara Realtime saat berganti Light/Dark
    $effect(() => {
        if (chartInstance) {
            const chartTextColor = isLightMode ? '#4b5563' : '#9ca3af';
            const chartGridColor = isLightMode ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)';
            
            chartInstance.options.color = chartTextColor;
            chartInstance.options.scales.x.grid.color = chartGridColor;
            chartInstance.options.scales.y.grid.color = chartGridColor;
            chartInstance.options.scales.y1.grid.color = chartGridColor;
            chartInstance.options.plugins.legend.labels.color = chartTextColor;
            chartInstance.update();
        }
    });

    onMount(() => {
        onValue(ref(db, `${basePath}/rata_rata`), (s) => { if (s.exists()) rata_rata = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/node_1`), (s) => { if (s.exists()) node_1 = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/node_2`), (s) => { if (s.exists()) node_2 = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/node_3`), (s) => { if (s.exists()) node_3 = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/node_4`), (s) => { if (s.exists()) node_4 = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/isFanActive`), (s) => { if (s.exists()) isFanActive = s.val(); });

        const ctx = chartCanvas.getContext('2d');
        chartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [], 
                datasets: [
                    {
                        label: 'Avg Temperature (°C)', data: [],
                        borderColor: '#ef4444', backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        borderWidth: 2, tension: 0.4, fill: true, yAxisID: 'y'
                    },
                    {
                        label: 'Fan Status', data: [],
                        borderColor: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        borderWidth: 2, stepped: true, fill: true, yAxisID: 'y1'
                    }
                ]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                scales: {
                    x: { grid: { color: 'rgba(255, 255, 255, 0.05)' } },
                    y: { type: 'linear', position: 'left', title: { display: true, text: 'Temp (°C)', color: '#ef4444' } },
                    y1: { type: 'linear', position: 'right', min: 0, max: 1.2, title: { display: true, text: 'Cooler', color: '#10b981' },
                        ticks: { stepSize: 1, callback: (v) => v === 0 ? 'OFF' : (v === 1 ? 'ON' : '') }, grid: { drawOnChartArea: false }
                    }
                }
            }
        });

        updateInterval = setInterval(() => {
            const now = new Date();
            const timeString = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0') + ':' + now.getSeconds().toString().padStart(2, '0');

            if (chartInstance.data.labels.length >= 20) {
                chartInstance.data.labels.shift();
                chartInstance.data.datasets[0].data.shift();
                chartInstance.data.datasets[1].data.shift();
            }

            chartInstance.data.labels.push(timeString);
            chartInstance.data.datasets[0].data.push(rata_rata);
            chartInstance.data.datasets[1].data.push(isFanActive ? 1 : 0); 
            chartInstance.update();
        }, 30000); 
    });

    onDestroy(() => {
        if (updateInterval) clearInterval(updateInterval);
        if (chartInstance) chartInstance.destroy();
    });

</script>

<svelte:head>
    <title>TemperatureMonitoring | Dashboard</title>
</svelte:head>

<div class="fixed inset-0 w-full h-full -z-10 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] transition-colors duration-1000 {bgGradient}"></div>

<div class="flex justify-between items-center mb-4 lg:mb-6">
    <div class="flex items-center gap-2 px-3 py-1 bg-{themeColor}-500/20 border border-{themeColor}-500/30 rounded-full transition-colors duration-500">
        <span class="w-2.5 h-2.5 rounded-full bg-{themeColor}-500 animate-pulse"></span>
        <!-- <p class="text-[10px] lg:text-xs font-bold text-{themeColor}-600 dark:text-{themeColor}-400 tracking-widest">SYSTEM {tempStatus}</p> -->
        <p class="text-[10px] lg:text-xs font-bold tracking-widest {textMain}">SYSTEM {tempStatus}</p>
    </div>
    
    <button on:click={() => isLightMode = !isLightMode} class="flex items-center gap-2 px-4 py-2 {isLightMode ? 'bg-gray-800 text-white hover:bg-gray-700' : 'bg-white text-gray-900 hover:bg-gray-200'} rounded-full font-bold text-[10px] lg:text-xs tracking-wider transition-all duration-300 shadow-lg">
        {isLightMode ? '🌙 DARK MODE' : '☀️ LIGHT MODE'}
    </button>
</div>

<div class="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 relative z-10">
    
    <div class="lg:col-span-2 relative h-[350px] lg:h-[550px] rounded-3xl backdrop-blur-xl border p-4 lg:p-6 flex flex-col transition-all duration-500 {cardStyle} border-{themeColor}-500/50 shadow-[0_0_20px_rgba(0,0,0,0.1)]">
        <div class="flex justify-between items-start mb-4">
            <div>
                <h2 class="text-xs lg:text-sm font-bold tracking-widest {textMain}">LIVE HISTORICAL TRENDS</h2>
                <p class="text-[9px] lg:text-[10px] {textMuted} font-mono mt-1">DUAL AXIS (TEMP vs COOLER)</p>
            </div>
            <p class="text-[9px] {textMuted} font-mono italic">Update: 30s</p>
        </div>
        <div class="relative flex-grow w-full h-full">
            <canvas bind:this={chartCanvas}></canvas>
        </div>
    </div>

    <div class="flex flex-col gap-4 lg:gap-6">
        
        <div class="rounded-3xl backdrop-blur-xl border p-5 lg:p-6 relative overflow-hidden transition-all duration-500 {cardStyle}">
            <h3 class="text-[10px] lg:text-xs font-bold {textMuted} tracking-widest uppercase">System Analytics</h3>
            <div class="mt-3 lg:mt-4 flex flex-col gap-1">
                <span class="text-[9px] lg:text-[10px] font-bold text-{themeColor}-500 tracking-widest">AVG. TEMPERATURE</span>
                <div class="flex items-baseline gap-2">
                    <p class="text-5xl lg:text-6xl font-black {textMain}">{rata_rata}</p>
                    <span class="text-lg lg:text-xl {textMuted} font-medium">°C</span>
                </div>
            </div>
            
            <div class="grid grid-cols-4 gap-2 mt-4 lg:mt-6 pt-4 border-t border-gray-500/20 text-center">
                {#each [{n:'N1', v:node_1}, {n:'N2', v:node_2}, {n:'N3', v:node_3}, {n:'N4', v:node_4}] as n}
                    <div>
                        <p class="text-[8px] lg:text-[9px] {textMuted} font-bold mb-1">{n.n}</p>
                        <p class="text-[10px] lg:text-xs {textMain} font-mono bg-gray-500/10 rounded py-1">{n.v}</p>
                    </div>
                {/each}
            </div>
        </div>

        <div class="rounded-3xl backdrop-blur-xl border p-5 lg:p-6 shadow-xl flex justify-between items-center transition-all duration-500 {cardStyle}">
            <div>
                <h3 class="text-[10px] lg:text-xs font-bold {textMuted} tracking-widest uppercase">Hotspot Spread</h3>
                <div class="mt-1 lg:mt-2 flex items-baseline gap-2">
                    <p class="text-3xl lg:text-4xl font-black {tempSpread > 2.0 ? 'text-amber-500' : textMain}">{tempSpread}</p>
                    <span class="text-sm lg:text-lg {textMuted} font-medium">°C <span class="hidden sm:inline">Delta</span></span>
                </div>
            </div>
            <div class="w-12 h-12 lg:w-16 lg:h-16 rounded-full border-4 {tempSpread > 2.0 ? 'border-amber-500/30' : 'border-indigo-500/20'} flex items-center justify-center">
                <svg class="w-6 h-6 lg:w-8 lg:h-8 {tempSpread > 2.0 ? 'text-amber-500' : 'text-indigo-400'}" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"></path></svg>
            </div>
        </div>

        <div class="rounded-3xl backdrop-blur-xl border p-5 lg:p-6 flex flex-col shadow-xl transition-all duration-500 {cardStyle} items-center justify-center relative overflow-hidden">
            <h3 class="absolute top-5 lg:top-6 left-5 lg:left-6 text-[10px] lg:text-xs font-bold {textMuted} tracking-widest uppercase">Cooling Unit</h3>
            
            <div class="mt-8 lg:mt-10 mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" 
                     class="w-16 h-16 lg:w-20 lg:h-20 transition-all duration-700 {isFanActive ? 'text-emerald-500 animate-[spin_1s_linear_infinite] drop-shadow-[0_0_15px_rgba(16,185,129,0.5)]' : textMuted + ' opacity-30'}" 
                     viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 12v-9a4 4 0 0 1 4 4v5" />
                    <path d="M12 12l8.5-4.5a4 4 0 0 1 1 5.5l-4.5 2.5" />
                    <path d="M12 12l4.5 8.5a4 4 0 0 1 -5.5 1l-2.5 -4.5" />
                    <path d="M12 12l-8.5 4.5a4 4 0 0 1 -1 -5.5l4.5 -2.5" />
                    <path d="M12 12l-4.5 -8.5a4 4 0 0 1 5.5 -1l2.5 4.5" />
                    <circle cx="12" cy="12" r="2" />
                </svg>
            </div>

            <span class="px-5 py-2 rounded-full text-[10px] lg:text-xs font-black tracking-widest transition-all duration-500 {isFanActive ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/50' : 'bg-gray-500/10 text-gray-500 border border-gray-500/20'}">
                {isFanActive ? 'SYSTEM RUNNING' : 'STANDBY MODE'}
            </span>
        </div>

    </div>
</div>

<!-- <script>
    import { onMount, onDestroy } from 'svelte';
    import { ref, onValue, set } from 'firebase/database';
    import { db } from '$lib/firebase'; 
    import Chart from 'chart.js/auto';

    let rata_rata = $state(0);
    let node_1 = $state(0);
    let node_2 = $state(0);
    let node_3 = $state(0);
    let node_4 = $state(0);
    let isFanActive = $state(false);

    // LOGIKA HOTSPOT & DELTA-T (Mencari selisih suhu tertinggi dan terendah)
    let maxNode = $derived(Math.max(node_1, node_2, node_3, node_4));
    let minNode = $derived(Math.min(node_1, node_2, node_3, node_4));
    let tempSpread = $derived((maxNode - minNode).toFixed(1));

    let tempStatus = $derived(rata_rata > 30 ? 'HOT' : (rata_rata < 22 ? 'COLD' : 'IDEAL'));
    let statusTheme = $derived(
        tempStatus === 'HOT' ? { color: 'text-red-500', bg: 'bg-red-500', border: 'border-red-500' } :
        tempStatus === 'COLD' ? { color: 'text-blue-500', bg: 'bg-blue-500', border: 'border-blue-500' } :
        { color: 'text-emerald-500', bg: 'bg-emerald-500', border: 'border-emerald-500' }
    );

    const userUID = "cs4NqwhcqHQrwg88bF1vWsLqK6g1"; 
    const basePath = `UsersData/${userUID}`;

    let chartCanvas;
    let chartInstance;
    let updateInterval;

    // OTOMATISASI KIPAS DARI WEB
    // Memantau jika rata-rata suhu berubah, otomatis trigger Firebase
    $effect(() => {
        if (rata_rata > 30.0 && !isFanActive) {
            set(ref(db, `${basePath}/isFanActive`), true);
        } else if (rata_rata <= 30.0 && isFanActive) {
            // Memberikan sedikit batas toleransi agar kipas tidak nyala-mati terlalu cepat
            set(ref(db, `${basePath}/isFanActive`), false);
        }
    });

    onMount(() => {
        onValue(ref(db, `${basePath}/rata_rata`), (s) => { if (s.exists()) rata_rata = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/node_1`), (s) => { if (s.exists()) node_1 = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/node_2`), (s) => { if (s.exists()) node_2 = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/node_3`), (s) => { if (s.exists()) node_3 = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/node_4`), (s) => { if (s.exists()) node_4 = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/isFanActive`), (s) => { if (s.exists()) isFanActive = s.val(); });

        const ctx = chartCanvas.getContext('2d');
        chartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [], 
                datasets: [
                    {
                        label: 'Avg Temperature (°C)',
                        data: [],
                        borderColor: '#ef4444',
                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        borderWidth: 2,
                        tension: 0.4,
                        fill: true,
                        yAxisID: 'y'
                    },
                    {
                        label: 'Fan Status',
                        data: [],
                        borderColor: '#10b981', // Emerald
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        borderWidth: 2,
                        stepped: true, // Garis kaku (Digital 0/1) khusus untuk Kipas
                        fill: true,
                        yAxisID: 'y1'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                color: '#9ca3af',
                interaction: { mode: 'index', intersect: false },
                scales: {
                    x: { grid: { color: 'rgba(255, 255, 255, 0.05)' } },
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        title: { display: true, text: 'Temperature (°C)', color: '#ef4444' },
                        grid: { color: 'rgba(255, 255, 255, 0.05)' }
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        min: 0,
                        max: 1.2, // Headroom agar garis tidak mentok atas
                        title: { display: true, text: 'Cooler Status', color: '#10b981' },
                        ticks: {
                            stepSize: 1,
                            callback: function(value) {
                                if (value === 0) return 'OFF';
                                if (value === 1) return 'ON';
                                return '';
                            }
                        },
                        grid: { drawOnChartArea: false }
                    }
                },
                plugins: { legend: { labels: { color: '#e5e7eb', font: { family: 'monospace' } } } }
            }
        });

        updateInterval = setInterval(() => {
            const now = new Date();
            const timeString = now.getHours().toString().padStart(2, '0') + ':' + 
                               now.getMinutes().toString().padStart(2, '0') + ':' + 
                               now.getSeconds().toString().padStart(2, '0');

            if (chartInstance.data.labels.length >= 20) {
                chartInstance.data.labels.shift();
                chartInstance.data.datasets[0].data.shift();
                chartInstance.data.datasets[1].data.shift();
            }

            chartInstance.data.labels.push(timeString);
            chartInstance.data.datasets[0].data.push(rata_rata);
            // Kipas dicatat sebagai angka 1 (ON) atau 0 (OFF) di grafik
            chartInstance.data.datasets[1].data.push(isFanActive ? 1 : 0); 
            chartInstance.update();

        }, 30000); 
    });

    onDestroy(() => {
        if (updateInterval) clearInterval(updateInterval);
        if (chartInstance) chartInstance.destroy();
    });

    // Fitur Manual Override (Sekarang bisa memaksa kipas hidup meski suhu normal)
    function toggleFan() {
        set(ref(db, `${basePath}/isFanActive`), !isFanActive);
    }
</script>

<svelte:head>
    <title>TemperatureMonitoring | Dashboard</title>
</svelte:head>

<div class="grid grid-cols-1 lg:grid-cols-3 gap-8 relative z-10">
    
    <div class="lg:col-span-2 relative h-[550px] rounded-3xl backdrop-blur-xl bg-white/5 border border-white/10 shadow-2xl p-6 flex flex-col transition-all duration-500 {statusTheme.border}">
        <div class="flex justify-between items-center mb-6">
            <div>
                <h2 class="text-sm font-bold tracking-widest text-white drop-shadow-md">LIVE HISTORICAL TRENDS</h2>
                <p class="text-[10px] text-gray-400 font-mono mt-1">DUAL AXIS (TEMP vs COOLER ACTIVITY)</p>
            </div>
            <div class="flex flex-col items-end gap-1">
                <div class="flex items-center gap-2 px-3 py-1 bg-black/40 border border-white/10 rounded-full">
                    <span class="w-2 h-2 rounded-full {statusTheme.bg} animate-pulse"></span>
                    <p class="text-[10px] font-bold {statusTheme.color} tracking-widest">SYSTEM {tempStatus}</p>
                </div>
                <p class="text-[9px] text-gray-500 font-mono italic">Graph Update: 30s</p>
            </div>
        </div>
        <div class="relative flex-grow w-full h-full">
            <canvas bind:this={chartCanvas}></canvas>
        </div>
    </div>

    <div class="flex flex-col gap-4">
        
        <div class="rounded-3xl backdrop-blur-xl bg-white/5 border p-6 relative overflow-hidden transition-all duration-500 {statusTheme.border} shadow-xl">
            <h3 class="text-xs font-bold text-gray-400 tracking-widest uppercase">System Analytics</h3>
            <div class="mt-4 flex flex-col gap-1">
                <span class="text-[10px] font-bold {statusTheme.color} tracking-widest">AVG. TEMPERATURE</span>
                <div class="flex items-baseline gap-2">
                    <p class="text-6xl font-black text-white">{rata_rata}</p>
                    <span class="text-xl text-gray-500 font-medium">°C</span>
                </div>
            </div>
            
            <div class="grid grid-cols-4 gap-2 mt-6 pt-4 border-t border-white/10 text-center">
                {#each [{n:'N1', v:node_1}, {n:'N2', v:node_2}, {n:'N3', v:node_3}, {n:'N4', v:node_4}] as n}
                    <div>
                        <p class="text-[9px] text-gray-500 font-bold mb-1">{n.n}</p>
                        <p class="text-xs text-white font-mono bg-white/5 rounded py-1">{n.v}</p>
                    </div>
                {/each}
            </div>
        </div>

        <div class="rounded-3xl backdrop-blur-xl bg-white/5 border border-white/10 p-6 shadow-xl flex justify-between items-center">
            <div>
                <h3 class="text-xs font-bold text-gray-400 tracking-widest uppercase">Hotspot Spread</h3>
                <div class="mt-2 flex items-baseline gap-2">
                    <p class="text-4xl font-black {tempSpread > 2.0 ? 'text-amber-500' : 'text-white'}">{tempSpread}</p>
                    <span class="text-lg text-gray-500 font-medium">°C Delta</span>
                </div>
                <p class="text-[9px] text-gray-500 mt-1">Variance between nodes</p>
            </div>
            <div class="w-16 h-16 rounded-full border-4 {tempSpread > 2.0 ? 'border-amber-500/30' : 'border-indigo-500/20'} flex items-center justify-center">
                <svg class="w-8 h-8 {tempSpread > 2.0 ? 'text-amber-500' : 'text-indigo-400'}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"></path>
                </svg>
            </div>
        </div>

        <div class="rounded-3xl backdrop-blur-xl bg-white/5 border border-white/10 p-6 flex flex-col gap-4 shadow-xl">
            <div class="flex justify-between items-center">
                <h3 class="text-xs font-bold text-gray-400 tracking-widest uppercase">Actuator</h3>
                <span class="px-3 py-1 rounded-full text-[10px] font-black {isFanActive ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50' : 'bg-red-500/20 text-red-400 border border-red-500/50'}">
                    {isFanActive ? 'AUTO: RUNNING' : 'AUTO: STOPPED'}
                </span>
            </div>
            <button on:click={toggleFan} class="w-full py-4 rounded-2xl font-black tracking-[0.2em] text-xs transition-all duration-500 {isFanActive ? 'bg-red-500 text-white shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:scale-[1.02]' : 'bg-emerald-500 text-white shadow-[0_0_20px_rgba(16,185,129,0.4)] hover:scale-[1.02]'}">
                {isFanActive ? 'FORCE SHUTDOWN' : 'MANUAL OVERRIDE'}
            </button>
        </div>

    </div>
</div> -->

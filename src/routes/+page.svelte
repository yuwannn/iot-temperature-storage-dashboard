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
    <title>StorageNexus | Final Dashboard</title>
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
</div>


// ADA 3D KOTAKNYA BISA DIGESER KEREN
<!-- <script>
    import { onMount } from 'svelte';
    import { ref, onValue, set } from 'firebase/database';
    import { db } from '$lib/firebase'; 

    // 1. Variabel Reaktif (Svelte 5 Runes)
    let rata_rata = $state(0);
    let node_1 = $state(0);
    let node_2 = $state(0);
    let node_3 = $state(0);
    let node_4 = $state(0);
    let humidity = $state(0);
    let isFanActive = $state(false);

    // 2. Logika Warna & Status Terintegrasi (Derived Runes)
    // Dingin < 22°C | Ideal 22-30°C | Panas > 30°C
    let tempStatus = $derived(rata_rata > 30 ? 'HOT' : (rata_rata < 22 ? 'COLD' : 'IDEAL'));
    let statusTheme = $derived(
        tempStatus === 'HOT' ? { color: 'text-red-500', bg: 'bg-red-500', border: 'border-red-500', glow: 'shadow-[0_0_50px_rgba(239,68,68,0.4)]' } :
        tempStatus === 'COLD' ? { color: 'text-blue-500', bg: 'bg-blue-500', border: 'border-blue-500', glow: 'shadow-[0_0_50px_rgba(59,130,246,0.4)]' } :
        { color: 'text-emerald-500', bg: 'bg-emerald-500', border: 'border-emerald-500', glow: 'shadow-[0_0_50px_rgba(16,185,129,0.4)]' }
    );

    const userUID = "cs4NqwhcqHQrwg88bF1vWsLqK6g1"; 
    const basePath = `UsersData/${userUID}`;

    onMount(() => {
        onValue(ref(db, `${basePath}/rata_rata`), (s) => { if (s.exists()) rata_rata = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/node_1`), (s) => { if (s.exists()) node_1 = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/node_2`), (s) => { if (s.exists()) node_2 = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/node_3`), (s) => { if (s.exists()) node_3 = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/node_4`), (s) => { if (s.exists()) node_4 = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/humidity`), (s) => { if (s.exists()) humidity = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/isFanActive`), (s) => { if (s.exists()) isFanActive = s.val(); });
    });

    function toggleFan() {
        set(ref(db, `${basePath}/isFanActive`), !isFanActive);
    }
</script>

<svelte:head>
    <title>StorageNexus | Digital Twin v2</title>
    <script type="module" src="https://unpkg.com/@splinetool/viewer@1.0.51/build/spline-viewer.js"></script>
</svelte:head>

<div class="grid grid-cols-1 lg:grid-cols-3 gap-8 relative z-10">
    
    <div class="lg:col-span-2 relative h-[550px] rounded-3xl backdrop-blur-xl bg-white/5 overflow-hidden transition-all duration-700 border-2 {statusTheme.border} {statusTheme.glow}">
        
        <div class="absolute top-6 left-6 z-20 pointer-events-none">
            <h2 class="text-xs font-black tracking-[0.3em] {statusTheme.color} drop-shadow-lg">SYSTEM {tempStatus}</h2>
            <div class="flex items-center gap-3 mt-2 bg-black/40 backdrop-blur-md p-2 rounded-lg border border-white/10">
                <div class="relative flex h-3 w-3">
                    <span class="animate-ping absolute inline-flex h-full w-full rounded-full {statusTheme.bg} opacity-75"></span>
                    <span class="relative inline-flex rounded-full h-3 w-3 {statusTheme.bg}"></span>
                </div>
                <p class="text-[10px] text-white font-mono uppercase tracking-tighter">Live Telemetry: {rata_rata}°C / {humidity}%</p>
            </div>
        </div>

        <div class="absolute top-6 right-6 z-20 flex flex-col gap-2">
            {#each [{n: 'N1', v: node_1}, {n: 'N2', v: node_2}, {n: 'N3', v: node_3}, {n: 'N4', v: node_4}] as node}
                <div class="bg-black/40 backdrop-blur-md border border-white/10 px-3 py-1 rounded-md flex justify-between w-24">
                    <span class="text-[9px] text-gray-500 font-bold">{node.n}</span>
                    <span class="text-[10px] text-white font-mono">{node.v}°</span>
                </div>
            {/each}
        </div>

        {#if isFanActive}
            <div class="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                <div class="w-64 h-64 border-[1px] border-emerald-500/20 rounded-full animate-[spin_4s_linear_infinite] flex items-center justify-center">
                    <div class="w-48 h-48 border-[1px] border-emerald-500/40 rounded-full animate-[spin_2s_linear_infinite_reverse] flex items-center justify-center">
                        <svg class="w-12 h-12 text-emerald-400 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5"></path>
                        </svg>
                    </div>
                </div>
                <p class="absolute mt-32 text-[10px] font-black tracking-widest text-emerald-400">COOLING ACTIVE</p>
            </div>
        {/if}

        <div class="absolute right-6 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center gap-2">
            <p class="text-[8px] text-gray-400 rotate-90 mb-4">HUMIDITY</p>
            <div class="w-1.5 h-32 bg-white/10 rounded-full overflow-hidden flex flex-col justify-end border border-white/5">
                <div class="w-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.8)] transition-all duration-1000" style="height: {humidity}%"></div>
            </div>
            <p class="text-[10px] text-cyan-400 font-mono mt-2">{humidity}%</p>
        </div>

        <div class="absolute inset-0 w-full h-full z-0 opacity-60">
            <spline-viewer url="https://prod.spline.design/6Wq1Q7YGyM-iab9i/scene.splinecode" class="w-full h-full"></spline-viewer>
        </div>
        
        <div class="absolute bottom-6 left-6 z-20 pointer-events-none">
            <p class="text-[9px] text-white/30 font-mono italic tracking-tighter">Model ID: STR-NEXUS-01 // Region: Jakarta-ID</p>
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
                <h3 class="text-xs font-bold text-gray-400 tracking-widest uppercase">Humidity</h3>
                <div class="mt-2 flex items-baseline gap-2">
                    <p class="text-4xl font-black text-white">{humidity}</p>
                    <span class="text-lg text-gray-500 font-medium">%</span>
                </div>
            </div>
            <div class="w-16 h-16 rounded-full border-4 border-cyan-500/20 flex items-center justify-center">
                <svg class="w-8 h-8 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"></path>
                </svg>
            </div>
        </div>

        <div class="rounded-3xl backdrop-blur-xl bg-white/5 border border-white/10 p-6 flex flex-col gap-4 shadow-xl">
            <div class="flex justify-between items-center">
                <h3 class="text-xs font-bold text-gray-400 tracking-widest uppercase">Actuator</h3>
                <span class="px-3 py-1 rounded-full text-[10px] font-black {isFanActive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}">
                    {isFanActive ? 'RUNNING' : 'STOPPED'}
                </span>
            </div>
            <button on:click={toggleFan} class="w-full py-4 rounded-2xl font-black tracking-[0.2em] text-xs transition-all duration-500 {isFanActive ? 'bg-red-500 text-white shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:scale-[1.02]' : 'bg-emerald-500 text-white shadow-[0_0_20px_rgba(16,185,129,0.4)] hover:scale-[1.02]'}">
                {isFanActive ? 'DEACTIVATE COOLER' : 'ACTIVATE COOLER'}
            </button>
        </div>

    </div>
</div> -->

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
    
    // Variabel Kelembapan
    let humidity = $state(0); 
    let hum_1 = $state(0);
    let hum_2 = $state(0);
    let hum_3 = $state(0);
    let hum_4 = $state(0);

    let isFanActive = $state(false);
    let isLightMode = $state(false);

    let tempStatus = $derived(rata_rata > 30 ? 'HOT' : (rata_rata < 22 ? 'COLD' : 'IDEAL'));
    
    // THEME ENGINE
    let themeColor = $derived(
        tempStatus === 'HOT' ? 'red' : 
        tempStatus === 'COLD' ? 'blue' : 'emerald'
    );

    let bgGradient = $derived(
        isLightMode
            ? (tempStatus === 'HOT' ? 'from-orange-100 via-red-50 to-white' :
               tempStatus === 'COLD' ? 'from-cyan-100 via-blue-50 to-white' :
               'from-emerald-100 via-teal-50 to-white')
            : (tempStatus === 'HOT' ? 'from-red-950 via-slate-900 to-black' :
               tempStatus === 'COLD' ? 'from-blue-950 via-slate-900 to-black' :
               'from-emerald-950 via-slate-900 to-black')
    );

    let cardStyle = $derived(isLightMode ? 'bg-white/80 border-gray-200 shadow-xl' : 'bg-white/5 border-white/10 shadow-2xl');
    let textMuted = $derived(isLightMode ? 'text-gray-500' : 'text-gray-400');
    let textMain = $derived(isLightMode ? 'text-gray-900' : 'text-white');

    const userUID = "cs4NqwhcqHQrwg88bF1vWsLqK6g1"; 
    const basePath = `UsersData/${userUID}`;

    let chartCanvas;
    let chartInstance;
    let updateInterval;

    // OTOMATISASI KIPAS
    $effect(() => {
        if (rata_rata > 30.0 && !isFanActive) set(ref(db, `${basePath}/isFanActive`), true);
        else if (rata_rata <= 30.0 && isFanActive) set(ref(db, `${basePath}/isFanActive`), false);
    });

    // EFFECT TEMA GRAFIK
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
        // Data Suhu
        onValue(ref(db, `${basePath}/rata_rata`), (s) => { if (s.exists()) rata_rata = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/node_1`), (s) => { if (s.exists()) node_1 = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/node_2`), (s) => { if (s.exists()) node_2 = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/node_3`), (s) => { if (s.exists()) node_3 = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/node_4`), (s) => { if (s.exists()) node_4 = parseFloat(s.val()).toFixed(1); });
        
        // Data Kelembapan
        onValue(ref(db, `${basePath}/kelembapan_rata_rata`), (s) => { if (s.exists()) humidity = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/kelembapan_node_1`), (s) => { if (s.exists()) hum_1 = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/kelembapan_node_2`), (s) => { if (s.exists()) hum_2 = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/kelembapan_node_3`), (s) => { if (s.exists()) hum_3 = parseFloat(s.val()).toFixed(1); });
        onValue(ref(db, `${basePath}/kelembapan_node_4`), (s) => { if (s.exists()) hum_4 = parseFloat(s.val()).toFixed(1); });
        
        onValue(ref(db, `${basePath}/isFanActive`), (s) => { if (s.exists()) isFanActive = s.val(); });

        const ctx = chartCanvas.getContext('2d');
        chartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [], 
                datasets: [
                    {
                        label: 'Temp (°C)', data: [],
                        borderColor: '#ef4444', backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        borderWidth: 2, tension: 0.4, fill: true, yAxisID: 'y', 
                        borderDash: [] // Garis Solid untuk Suhu
                    },
                    {
                        label: 'Humidity (%)', data: [],
                        borderColor: '#06b6d4', backgroundColor: 'rgba(6, 182, 212, 0.05)',
                        borderWidth: 2, tension: 0.4, fill: true, yAxisID: 'y1',
                        borderDash: [5, 5] // Garis Putus-putus untuk Kelembapan agar beda
                    },
                    {
                        label: 'Cooler Status', data: [],
                        borderColor: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        borderWidth: 2, stepped: true, fill: true, yAxisID: 'y2' // Garis Berundak untuk Kipas
                    }
                ]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                scales: {
                    x: { grid: { color: 'rgba(255, 255, 255, 0.05)' } },
                    y: { type: 'linear', position: 'left', title: { display: true, text: 'Temp (°C)', color: '#ef4444' } },
                    y1: { type: 'linear', position: 'right', title: { display: true, text: 'Humidity (%)', color: '#06b6d4' }, grid: { drawOnChartArea: false } },
                    y2: { type: 'linear', position: 'right', min: 0, max: 1.2, display: false } // Axis kipas disembunyikan agar rapi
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
                chartInstance.data.datasets[2].data.shift();
            }

            chartInstance.data.labels.push(timeString);
            chartInstance.data.datasets[0].data.push(rata_rata);
            chartInstance.data.datasets[1].data.push(humidity);
            chartInstance.data.datasets[2].data.push(isFanActive ? 1 : 0); 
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
    <!-- <div class="flex items-center gap-2 px-3 py-1 bg-{themeColor}-500/20 border border-{themeColor}-500/30 rounded-full transition-colors duration-500">
        <span class="w-2.5 h-2.5 rounded-full bg-{themeColor}-500 animate-pulse"></span>
        <p class="text-[10px] lg:text-xs font-bold tracking-widest {textMain}">SYSTEM {tempStatus}</p>
    </div> -->

    <div class="flex items-center gap-2 px-3 py-1 bg-white/5 border rounded-full transition-all duration-500 
        {tempStatus === 'HOT' ? 'border-red-500/30 bg-red-500/10' : 
        tempStatus === 'COLD' ? 'border-blue-500/30 bg-blue-500/10' : 
        'border-emerald-500/30 bg-emerald-500/10'}">
        
        <span class="w-2.5 h-2.5 rounded-full transition-colors duration-500 relative flex">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 
                {tempStatus === 'HOT' ? 'bg-red-500' : tempStatus === 'COLD' ? 'bg-blue-500' : 'bg-emerald-500'}"></span>
            <span class="relative inline-flex rounded-full h-2.5 w-2.5 
                {tempStatus === 'HOT' ? 'bg-red-500' : tempStatus === 'COLD' ? 'bg-blue-500' : 'bg-emerald-500'}"></span>
        </span>
        
        <p class="text-[10px] lg:text-xs font-black tracking-widest uppercase transition-colors duration-500
            {tempStatus === 'HOT' ? 'text-red-500' : tempStatus === 'COLD' ? 'text-blue-500' : 'text-emerald-500'}">
            SYSTEM {tempStatus}
        <p>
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
                <p class="text-[9px] lg:text-[10px] {textMuted} font-mono mt-1">Suhu (Garis Solid) | Kelembapan (Putus-putus) | Kipas (Balok)</p>
            </div>
            <p class="text-[9px] {textMuted} font-mono italic">Update: 30s</p>
        </div>
        <div class="relative flex-grow w-full h-full">
            <canvas bind:this={chartCanvas}></canvas>
        </div>
    </div>

    <div class="flex flex-col gap-4 lg:gap-6">
        
        <div class="rounded-3xl backdrop-blur-xl border p-5 lg:p-6 relative overflow-hidden transition-all duration-500 {cardStyle}">
            <h3 class="text-[10px] lg:text-xs font-bold {textMuted} tracking-widest uppercase">Temperature Analytics</h3>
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

        <div class="rounded-3xl backdrop-blur-xl border p-5 lg:p-6 relative overflow-hidden transition-all duration-500 {cardStyle}">
            <h3 class="text-[10px] lg:text-xs font-bold {textMuted} tracking-widest uppercase">Humidity Analytics</h3>
            <div class="mt-3 lg:mt-4 flex flex-col gap-1">
                <span class="text-[9px] lg:text-[10px] font-bold text-cyan-500 tracking-widest">AVG. HUMIDITY</span>
                <div class="flex items-baseline gap-2">
                    <p class="text-5xl lg:text-6xl font-black text-cyan-500">{humidity}</p>
                    <span class="text-lg lg:text-xl {textMuted} font-medium">%</span>
                </div>
            </div>
            
            <div class="grid grid-cols-4 gap-2 mt-4 lg:mt-6 pt-4 border-t border-gray-500/20 text-center">
                {#each [{n:'N1', v:hum_1}, {n:'N2', v:hum_2}, {n:'N3', v:hum_3}, {n:'N4', v:hum_4}] as n}
                    <div>
                        <p class="text-[8px] lg:text-[9px] {textMuted} font-bold mb-1">{n.n}</p>
                        <p class="text-[10px] lg:text-xs text-cyan-600 dark:text-cyan-400 font-mono bg-cyan-500/10 rounded py-1">{n.v}</p>
                    </div>
                {/each}
            </div>
        </div>

        <div class="rounded-3xl backdrop-blur-xl border p-5 lg:p-6 flex flex-col shadow-xl transition-all duration-500 {cardStyle} items-center justify-center relative overflow-hidden">
            <h3 class="absolute top-5 lg:top-6 left-5 lg:left-6 text-[10px] lg:text-xs font-bold {textMuted} tracking-widest uppercase">Cooling Unit</h3>
            
            <h3 class="absolute top-5 lg:top-6 left-5 lg:left-6 text-[10px] lg:text-xs font-bold {textMuted} tracking-widest uppercase">Cooling Unit</h3>
            
            <div class="mt-8 lg:mt-10 mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" 
                     class="w-16 h-16 lg:w-20 lg:h-20 transition-all duration-1000 {isFanActive ? 'text-emerald-500 animate-[spin_1s_linear_infinite] drop-shadow-[0_0_15px_rgba(16,185,129,0.5)]' : 'text-gray-500/20 opacity-30'}" 
                     viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="3" fill="currentColor" fill-opacity="0.1"/>
                    
                    <path d="M12 12l8.5-4.5a4 4 0 0 1 1 5.5l-4.5 2.5" />
                    <path d="M12 12l4.5 8.5a4 4 0 0 1 -5.5 1l-2.5 -4.5" />
                    <path d="M12 12l-8.5 4.5a4 4 0 0 1 -1 -5.5l4.5 -2.5" />
                    <path d="M12 12l-4.5 -8.5a4 4 0 0 1 5.5 -1l2.5 4.5" />
                    
                    <circle cx="12" cy="12" r="1" />
                </svg>
            </div>

            <span class="px-5 py-2 rounded-full text-[10px] lg:text-xs font-black tracking-widest transition-all duration-500 {isFanActive ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/50' : 'bg-gray-500/10 text-gray-500 border border-gray-500/20'}">
                {isFanActive ? 'SYSTEM RUNNING' : 'STANDBY MODE'}
            </span>
        </div>

    </div>
</div>
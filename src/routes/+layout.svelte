<script>
    import './layout.css';
    import { onMount } from 'svelte';
    import { auth } from '$lib/firebase';
    import { onAuthStateChanged, signOut } from 'firebase/auth';
    import { goto } from '$app/navigation';
    import { page } from '$app/stores';

    let user = $state(null);
    let authInitialized = $state(false);
    
    // VARIABEL STATE UNTUK POPUP LOGOUT
    let showLogoutPopup = $state(false);

    onMount(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            user = currentUser;
            authInitialized = true;

            if (!user && $page.url.pathname !== '/login') goto('/login');
            if (user && $page.url.pathname === '/login') goto('/');
        });
        return () => unsubscribe();
    });

    // FUNGSI EKSEKUSI KELUAR SISTEM
    async function executeLogout() {
        showLogoutPopup = false;
        await signOut(auth);
    }
</script>

{#if !authInitialized}
    <div class="min-h-screen bg-slate-900 flex justify-center items-center">
        <div class="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
{:else}
    <div class="min-h-screen flex flex-col font-sans transition-colors duration-1000 relative">
        
        {#if user}
        <nav class="sticky top-0 z-50 backdrop-blur-xl bg-white/10 border-b border-gray-500/20 px-4 lg:px-6 py-4 shadow-sm">
            <div class="flex justify-between items-center max-w-7xl mx-auto">
                <div class="flex items-center gap-2 lg:gap-3">
                    <div class="w-3 h-3 bg-cyan-400 rounded-full animate-pulse"></div>
                    <h1 class="text-lg lg:text-xl font-bold tracking-widest text-cyan-500">TEMPERATURE<span class="text-gray-400">MONITORING</span></h1>
                </div>
                
                <div class="flex items-center gap-4 lg:gap-6">
                    <span class="hidden md:inline px-4 py-1.5 bg-emerald-500/10 text-emerald-500 rounded-full text-[10px] font-bold tracking-widest border border-emerald-500/30 uppercase">
                        {user.email}
                    </span>
                    <button on:click={() => showLogoutPopup = true} class="text-xs lg:text-sm font-bold text-gray-500 hover:text-red-500 transition-colors tracking-widest">LOGOUT</button>
                </div>
            </div>
        </nav>
        {/if}

        <main class="max-w-7xl w-full mx-auto p-4 lg:p-6 flex-grow flex flex-col">
            <slot /> 
        </main>

        {#if showLogoutPopup}
            <div on:click={() => showLogoutPopup = false} class="fixed inset-0 w-full h-full bg-black/60 backdrop-blur-sm z-[100] flex justify-center items-center p-4">
                
                <div on:click|stopPropagation class="w-full max-w-[340px] p-6 rounded-3xl bg-slate-900 border border-white/10 shadow-2xl text-center flex flex-col gap-5 text-white bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 to-black animate-[scaleIn_0.2s_ease-out]">
                    
                    <div class="mx-auto w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500">
                        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path>
                        </svg>
                    </div>

                    <div class="flex flex-col gap-1.5">
                        <h3 class="text-base font-black tracking-widest uppercase">Konfirmasi Keluar</h3>
                        <p class="text-xs text-gray-400 font-mono tracking-tight leading-relaxed">Apakah Anda yakin ingin memutuskan sesi dan keluar dari sistem?</p>
                    </div>

                    <div class="grid grid-cols-2 gap-3 mt-2">
                        <button on:click={() => showLogoutPopup = false} class="w-full py-3 bg-white/5 border border-white/10 rounded-xl text-xs font-bold tracking-wider hover:bg-white/10 transition-colors">
                            BATAL
                        </button>
                        <button on:click={executeLogout} class="w-full py-3 bg-gradient-to-r from-red-600 to-red-700 text-white font-bold text-xs tracking-wider rounded-xl transition-all shadow-[0_4px_15px_rgba(239,68,68,0.2)] active:scale-[0.98]">
                            YA, KELUAR
                        </button>
                    </div>
                </div>
            </div>
        {/if}

    </div>
{/if}

<style>
    /* Animasi Halus Munculnya Popup dari Kecil ke Ukuran Asli */
    @keyframes scaleIn {
        from { transform: scale(0.95); opacity: 0; }
        to { transform: scale(1); opacity: 1; }
    }
</style>